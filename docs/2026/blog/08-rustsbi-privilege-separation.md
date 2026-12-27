---
num: "08"
slug: "08-rustsbi-privilege-separation"
title: "RustSBI 固件内特权分离：如何把语言安全延伸到机器态架构？"
orig_title: "Rust 与系统安全：RustSBI 的固件内特权分离"
speaker: "姚礼兴"
category: "内核与固件安全"
category_slug: "kernel"
date: "2026-12-26"
bili_url: "https://www.bilibili.com/video/BV1t1S7zuEtr"
digest: "剖析 RISC-V 固件中 unsafe 代码隐患，通过原型层与运行时层最小可信基隔离，兼顾内存安全与超越 OpenSBI 的性能。"
---
> 本文整理自 GTOC Forum 2026 演讲《Rust 与系统安全：RustSBI 的固件内特权分离》，主讲人：姚礼兴。下文以作者第一人称视角叙述。

这次我代表 RustSBI 社区，分享我们如何结合 Rust 语言特性与系统架构设计，构建安全且高效的 RISC-V SBI 固件。面对底层固件中无法回避的 `unsafe` 代码风险，我们在机器态（M-mode）内部设计了一套特权分离架构，将上层 SBI 服务编排与下层最小可信基运行时隔离开来，并依托零成本抽象在真实硬件基准测试中取得了领先 OpenSBI 的性能表现。

![RustSBI 固件内特权分离：如何把语言安全延伸到机器态架构？ 幻灯片 1](images/08/slide_01.webp)

## RISC-V 系统中的 RustSBI 定位与安全起点

在深入特权分离架构之前，我想先从操作系统的视角说明什么是 SBI（Supervisor Binary Interface）以及 RustSBI 在 RISC-V 系统中的位置。

![RustSBI 固件内特权分离：如何把语言安全延伸到机器态架构？ 幻灯片 2](images/08/slide_02.webp)


假设操作系统内核刚刚启动，此时还没有初始化任何平台专属的串口驱动，它该如何打印出第一个字符？在 RISC-V 体系下，内核不需要关心具体开发板的串口寄存器布局，只需按照 SBI 调试控制台（DBCN）扩展约定填入参数并执行 `ecall` 指令，就能交由底层的 RustSBI 完成字符输出：

```rust
pub fn console_write_byte(byte: u8) -> isize {
    let error: isize;
    unsafe {
        core::arch::asm!(
            "ecall",
            inlateout("a0") byte as usize => error,
            lateout("a1") _,
            in("a6") 2,
            in("a7") 0x4442434E,
        );
    }
    error
}
```

在这段调用中，`a7` 寄存器写入 `0x4442434E` 用于选中 DBCN 扩展，`a6` 写入 `2` 表示单字节写入功能，`a0` 传入待打印字符并接收返回值。内核只需遵循这套统一接口，便能跨平台复用基础硬件服务。

从 RISC-V 的特权软件层级来看，应用程序运行在用户态（U-mode），操作系统内核与虚拟化 H 扩展主要运行在内核态（S-mode），而 SBI 固件运行在比内核态高一级的机器态（M-mode），直接与底层 RISC-V 硬件交互。

在系统引导链中，信任根引导程序承接 RISC-V ROM 硬件信任根，启动并认证安全 SBI 固件。SBI 固件早于操作系统运行并常驻后台，既可以直接引导操作系统启动，也可以先启动 ArceBoot、LinuxBoot 或 UEFI 等内核态引导程序，再加载 Linux 等操作系统，同时持续为内核稳定运行提供 SBI 服务。

正因 SBI 处于特权级的最底层，上层的可信执行环境（Enclave TEE）、机密虚拟机（CVM）、信任链以及各类高安全系统应用，都必须以 SBI 固件自身的稳定性和安全性为前提。

## 超越语言安全：固件中 unsafe 代码的架构挑战

为了守住这层底层安全防线，我们选择使用 Rust 来开发 SBI 固件。面向底层固件场景，Rust 具备几项天然优势：

![RustSBI 固件内特权分离：如何把语言安全延伸到机器态架构？ 幻灯片 3](images/08/slide_03.webp)


- **裸机运行能力**：无需依赖操作系统，也没有垃圾回收带来的停顿与额外开销。
- **编译期内存安全**：通过所有权与借用检查，在编译阶段拦截空指针、越界和悬垂引用等常见内存误用。
- **安全抽象与并发安全**：能够用类型系统约束硬件访问权限，并限制跨线程共享以防范数据竞争。
- **现代工程工具链**：借助 Cargo 管理模块依赖并支持交叉编译，显著改善底层固件的工程维护体验。

然而，仅有 Rust 语言层面的安全检查还远远不够。开发 SBI 这类直接操控硬件的机器态固件，必然要面对大量底层寄存器读写、物理内存操作和内联汇编，这些逻辑必须写在 `unsafe` 代码块中，超出了 Rust 编译器的自动保障范围。

如果固件内部缺乏清晰的安全边界，一处驱动或服务代码里的 `unsafe` 误操作就可能破坏全局状态，进而威胁上层操作系统和机密计算环境。因此，我们开始思考如何通过软件架构设计，把语言层面的安全能力转化为系统架构层面的安全保障。

## 固件内特权分离：双层架构与串口 MMIO 隔离实践

基于上述思考，我们在 RustSBI 中设计了固件内特权分离架构。虽然称为特权分离，但整个 RustSBI 固件依然运行在单一的机器态保护域内；我们是在软件模块之间划出严格的权限边界，将固件拆分为上下两层：

![RustSBI 固件内特权分离：如何把语言安全延伸到机器态架构？ 幻灯片 4](images/08/slide_04.webp)


- **上层 `rustsbi-prototyper`（安全产品层）**：负责 SBI 服务的策略配置、组装与请求分发，包含入口 `run(BootContext)`、平台与 DTB 策略、日志组件以及实现 `machine::SupervisorCallHandler` 的 SBI 分发器，覆盖 `BASE`、`TIME`、`IPI`、`HSM`、`RFENCE`、`SRST`、`DBCN`、`PMU` 等标准扩展。
- **下层 `machine` / `Runtime`（受信任机器层）**：作为整个项目的最小可信基（Minimal TCB），集中掌管全部硬件操作、机器资源与私有 `unsafe` 实现，包括启动初始化、陷入与上下文管理（`ecall` 与 `mret`）、内存与 PMP、Hart 管理、IPI 与远程栅栏、定时器与 PMU、中断控制器（AIA / PLIC / ACLINT）以及设备后端。

两层之间通过明确的能力接口解耦。`Runtime` 向上层交付 `BootContext`、具备所有权的受限能力对象（`PlatformInfo`、`SupervisorMemory`、`Timer`、`IpiSender`、`HartControl`、`RemoteFence`、`Console`、`SystemReset`、`Pmu`）以及类型化的 `SupervisorCall`，而 `rustsbi-prototyper` 只能通过这些受限接口发起调用，不能直接接触裸指针或底层硬件资源。

这种分层带来了两方面直接收益。一方面，无论我们在 `rustsbi-prototyper` 层扩展新的 SBI 服务还是修改已有服务代码，局部缺陷都不会波及其他服务，更不会导致整个 SBI 固件崩溃；另一方面，它清晰划分了社区协作界面：开发者可以依托 `Runtime` 提供的安全接口放心维护具体 SBI 服务，安全研究者也能将漏洞挖掘与审计精力集中在体量紧凑的 `Runtime` 最小可信基上。

以构建 MMIO 串口驱动为例，可以更直观地看到这套边界如何发挥作用。串口驱动需要读写外设映射的物理地址窗口，如果直接允许 `prototype` 层获取并计算物理地址，一旦地址偏移出现差错，就可能误改固件自身内存或操作系统内存，引发固件乃至整机崩溃。

在我们的设计中，物理地址的解析与校验完全收口在 `Runtime` 层：

1. `Runtime` 层独占解析平台描述信息，提取串口寄存器窗口范围，并对物理内存区域完成冲突与安全检查，构造出 `RegRange` 凭证。
2. 上层驱动凭 `RegRange` 向运行时申请访问权限，获得受边界约束的 `MmioRegion` 句柄。
3. 驱动只能通过 `MmioRegion` 按偏移读写寄存器：落在串口寄存器窗口内的正常写入（例如写入字符 `A`）会被放行，任何试图越界写入固件内存或系统内存的操作都会在接口边界被直接拒绝。

通过把物理地址权限封装进 `RegRange` 与 `MmioRegion` 类型中，无论上层驱动如何使用这段内存区域，都不会越权破坏固件运行环境。

## 零成本抽象的性能验证与软硬件生态进展

在底层固件中引入多层抽象与边界检查，大家最关心的问题往往是性能损耗。得益于 Rust 的零成本抽象以及我们持续的底层优化，这套特权分离架构没有拖慢关键调用路径，反而在绝大多数基准测试中领先 OpenSBI。

![RustSBI 固件内特权分离：如何把语言安全延伸到机器态架构？ 幻灯片 5](images/08/slide_05.webp)


我们搭建了公开的性能评测网站 `perf.rustsbi.com`，覆盖多款真实 RISC-V 开发板以及 QEMU 虚拟平台。以 2026 年 12 月在 SpacemiT K1 实板上运行的 `mbench quick` 单次调用中位耗时为例，对比 OpenSBI v1.9 的实测结果如下：

- **查询 SBI 版本**：RustSBI 耗时 `199.58 ns`，OpenSBI v1.9 为 `212.50 ns`。
- **设置定时器**：RustSBI 耗时 `225.00 ns`，OpenSBI v1.9 为 `264.16 ns`。
- **查询核心状态**：RustSBI 耗时 `235.83 ns`，OpenSBI v1.9 为 `292.91 ns`。

在全志 D1 哪吒开发板的 74 项基准对比中，RustSBI 全部通过且在 42 项测试中跑得更快，其中 `base/get_spec_version`（`410.37 ns` 对比 OpenSBI v1.8 的 `478.81 ns`）、`time/set_timer`（`785.07 ns` 对比 `929.75 ns`）以及 `hsm/get_status`（`545.37 ns` 对比 `749.56 ns`）均表现出明显延迟优势。

2024 年至 2026 年，RustSBI 也获得了多项行业与社区认可：2024 年入选武汉市十大优秀开源软件项目，2025 年入选 OSCAR「开源+」项目及社区典型案例，2026 年入选 CCF ODTC 与天工开物基金会开源激励计划（开源项目方向 B 类）以及青年开源专项基金种子计划第一批重点支持项目。

与此同时，RustSBI 的软硬件生态正在持续扩展：

- **运行平台**：已支持 SpacemiT K1 / K3、全志 F101、D1 Nezha、VisionFive 2、Avaota F1、Yuzuki Neko、HPM6360 等多款真实 RISC-V 开发板，以及 QEMU `virt` 虚拟机平台。
- **引导与验证**：适配 U-Boot、EDK II、oreboot 与 Miralis 等多种引导程序与验证框架。
- **操作系统**：支持超过 30 个操作系统，涵盖 Linux、Ubuntu、Fedora、Arch Linux、openEuler、openRuyi、FreeBSD、OpenWrt 等主流系统，以及 Asterinas、ArceOS、rCore、NuttX、Zephyr、seL4 Microkit、PolyOS 等 Rust 与微内核生态。

我们预计在明年初发布 RustSBI 的新版本。项目源码托管在 `github.com/rustsbi/rustsbi`，欢迎更多开发者加入社区，既可以基于 `Runtime` 提供的安全接口参与 SBI 服务构建，也欢迎大家一起审视和挖掘 `Runtime` 最小可信基中的潜在问题，共同完善 RISC-V 底层安全固件生态。
