# GTOC Forum

格维开源社区的线上技术论坛。会议文章、视频回放和投稿格式见[论坛首页](https://forum.gevico.online/)。日常议题讨论见 [GitHub Issues](https://github.com/gevico/gtoc-forum/issues)。

## 构建网站

前端使用 Nuxt 4、Vue 3 和 TypeScript，目录组织参考 [MFCP 官网源码](https://github.com/missionhub-oss/mfcp/tree/main/frontend)。在仓库根目录使用 npm 构建，Node.js 版本要求见 `package.json` 的 `engines.node`，GitHub Pages 使用 Node.js 22。

```sh
npm ci
npm run build
npm run check:output
```

打开 `frontend/.output/public/index.html` 即可查看生成的首页。开发时运行 `npm run dev`，提交前可用 `npm run typecheck` 检查 TypeScript 和 Vue 组件。GitHub Pages 发布 `frontend/.output/public/`。

## 维护内容

- 每届会议信息、征集方向和邮件模板由 `docs/年份/forum.json` 提供。首页展示有会议配置的最新年份。`cover_image` 指向发布目录中的封面图片。
- 议题分类使用 `docs/年份/方向/index.md`。年份目录的 `index.md` 决定展示顺序，有内容的分类会出现在资料区。
- 议题文章放在 `docs/年份/blog/`，图片可放在文章旁的 `images/`。构建自动生成该年的文章目录和 `blog/年份/slug.html`，文章的 `slug` 对应公开地址。

## 前端目录

- `frontend/app/pages/` 定义首页、年度目录和文章详情三种页面。
- `frontend/app/layouts/` 和 `frontend/app/components/` 维护公共布局、导航、封面、投稿和文章组件。
- `frontend/app/assets/css/` 维护样式，`frontend/public/assets/` 存放社区标识、字体、封面图和邮件模板复制脚本。
- `frontend/scripts/content.ts` 读取 Markdown 和 JSON。`frontend/modules/forum-content.ts` 在构建时生成 `frontend/.data/forum.json`，并根据文章的年份和 `slug` 登记静态页面地址。

页面使用格维开源社区的[官方标识](https://github.com/gevico/logos)，许可为 Apache-2.0。

<details>
<summary>2026 年主视觉制作说明</summary>

[处理器分层图](frontend/public/assets/processor-2026.webp) 使用内置 ImageGen 生成，已转换为 WebP。生成时使用的提示词如下。

> Dark navy studio, three floating layers of an AI processor in an exploded isometric view. A glass logic die etched with an intricate silicon floorplan, a vivid cobalt substrate and a silver contact grid. The upper left edge dissolves into a fine ice-blue simulation wireframe. Restrained cyan rim lighting, macro product photography, precise material detail. Center the complete sculpture in a 4:3 frame with dark breathing room on all sides. No text, labels or logos.

</details>
