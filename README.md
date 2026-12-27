# GTOC Forum

格维开源社区的线上技术论坛。2026 年议题通过邮件申报，投稿格式与往届资料见[论坛首页](https://forum.gevico.online/)。日常议题讨论可以在 [GitHub Issues](https://github.com/gevico/gtoc-forum/issues) 发起。

## 本地生成

在 Python 3.10 或更高版本的虚拟环境中执行以下命令，随后打开根目录的 `index.html`。

```sh
python -m pip install -r requirements.txt
python generate.py
```

本届论坛信息、征集方向和投稿模板保存在 `docs/2026/forum.json`。会议资料按 `docs/年份/方向/index.md` 维护，年份目录的 `index.md` 决定展示顺序，有内容的分类会自动出现在资料区；完整演讲博客文章存放在 `docs/年份/blog/`，运行 `python generate.py` 时会自动生成首页 `index.html` 与 `blog/年份/` 静态文章页。

页面使用格维开源社区的[官方标识](https://github.com/gevico/logos)，许可为 Apache-2.0。

<details>
<summary>2026 年主视觉制作说明</summary>

[处理器分层图](assets/processor-2026.webp) 使用内置 ImageGen 生成，已转换为 WebP。生成时使用的提示词如下。

> Dark navy studio, three floating layers of an AI processor in an exploded isometric view. A glass logic die etched with an intricate silicon floorplan, a vivid cobalt substrate and a silver contact grid. The upper left edge dissolves into a fine ice-blue simulation wireframe. Restrained cyan rim lighting, macro product photography, precise material detail. Center the complete sculpture in a 4:3 frame with dark breathing room on all sides. No text, labels or logos.

</details>
