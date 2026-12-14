---
name: zyyv-workspace
description: 在 zyyv.dev 仓库中开发、修复或审查主站、摄影站和共享 UI。用于确定改动归属、遵循 Nuxt SSR 约定、选择本地验证命令，或处理 Cloudflare 运行时与数据迁移。
---

# zyyv.dev 项目开发规范

## 确定改动归属

- **主站 `zyyv.dev`**。[`packages/zyyv.dev`](../../../packages/zyyv.dev)。页面在 `app/pages/`，文章在 `content/posts/`，文章元数据以 `content.config.ts` 为准，文章评论和站点统计的接口在 `server/`。
- **摄影站 `photos.zyyv.dev`**。[`packages/photos`](../../../packages/photos)。图库、地图、照片详情和管理界面在 `app/`，Nitro 接口在 `server/api/`，前后端共用的照片类型与常量在 `shared/`。
- **两站共用的外壳**。[`packages/ui`](../../../packages/ui)。两站通过 Nuxt layer `@zyyv/ui` 共用页头、外层布局、主题切换、字体和背景。域名和开发端口由 `@zyyv/ui/site` 提供。
- 以后没有我的允许，不允许随便改动 README

站点专属的组件、样式和逻辑放在所属应用。修改共享层时同时检查两站。新增共用依赖或更新共用版本时，沿用 [`pnpm-workspace.yaml`](../../../pnpm-workspace.yaml) 的 catalog 与根 lockfile。

## 页面与交互

- Vue 组件使用 `<script setup lang="ts">`，沿用所属应用的组件、composable 和 UnoCSS 约定。浏览器 API、Web Audio 和需要 DOM 的库在客户端初始化，保持 SSR 首次渲染可用。
- 新增或修改交互入口时，默认保持静音。按 [Cuelume 音效规范](../zyyv-interaction-sounds/SKILL.md) 审查需要反馈的少数操作。涉及动效时，应用 [Motion for Vue 规范](../zyyv-motion/SKILL.md)，优先复用所属应用的动效组件。
- 图片、导航、按钮、装饰文案、短标签和只用于提示的界面文案应防止误选。先检查共享层的 `packages/ui/app/styles/site.css`，组件内额外需要禁选时，用 UnoCSS `select-none` 标记对应元素或纯界面区域。
- 文章正文、评论、动态正文、代码、表单输入和有复制用途的数据保留原生选中行为。混合区域只标记具体的界面标签和提示，避免在 `html`、`body`、`main` 或页面外层统一禁选。
- 页面开发时，取消掉 focus-visible 样式和 UnoCSS focus-visible 变体，保留浏览器默认的键盘焦点指示器。新增 hover 样式时，使用 UnoCSS media-hover 变体，保持鼠标悬停行为在 `@media (hover: hover) and (pointer: fine)` 内。
- 使用 css 是，应该优先使用 UnoCSS 语法进行开发。
  - 遇到复杂样式时，使用 vue sfc scoped 样式，避免全局样式污染。新增样式时，检查是否有现成的 UnoCSS 变体或组件可复用。
  - 如果是全局样式，需要检查 zyyv.dev 和 photos 两个项目是否共用，如果是共用的样式，需要放在 packages/ui/app/styles/ 下。
  - 遇到需要使用 css 变量的情况，应该优先使用 UnoCSS 变量，避免使用 css 变量。 使用 `$variable` 的语法，例如：`text-$variable` `bg-$variable`。如果确实需要使用 css 变量，应该在 packages/ui/app/styles/ 下新增 css 变量文件，并在 packages/ui/app/styles/main.css 中引入。

## Workers 与数据

- 两站各有自己的 `wrangler.jsonc` 和运行时配置。Worker 绑定从所属应用现有的服务端工具获取。环境变量名称以应用的 `.env.example` 和 [仓库 README](../../../README.md) 为准，密钥保留在服务端运行时配置。
- 两站共用 D1，各自维护 `migrations/`。新增迁移前检查两边现有编号，将迁移放在对应应用，保留已经应用的迁移文件名和内容。摄影站使用 D1 保存元数据、R2 保存原图和预览图。
- 摄影站本地 Nuxt 开发服务器默认把图库、资源、反应和后台 API 代理到线上 Worker。新增依赖绑定的接口时，检查 `packages/photos/nuxt.config.ts` 的代理规则是否覆盖请求。写入验证可通过 `NUXT_DEV_API_ORIGIN` 指向测试 Worker，或使用模拟绑定检查处理逻辑。参见 [摄影站 README](../../../packages/photos/README.md)。

## 本地开发与验证

- 使用 Node.js 26 和根 `package.json` 指定的 pnpm 版本。需要安装依赖时在根目录运行 `pnpm install --frozen-lockfile`。执行 `pnpm dev` 启动两站，或用 `pnpm --filter zyyv.dev dev` 启动主站（4321）、`pnpm dev:photos` 启动摄影站（4322）。
- 代码改动在根目录运行 `pnpm lint`，并用 `pnpm --filter zyyv.dev run typecheck` 或 `pnpm --filter photos run typecheck` 检查受影响的应用。共享层改动用 `pnpm typecheck` 覆盖两站。CI 从根目录运行 lint 和两站类型检查。
- 涉及 SSR、预渲染、构建配置或 Worker 打包时，运行受影响应用的 `pnpm --filter <应用名> run build`。涉及页面行为时，在实际路由验证改动和受影响的交互。
- 每次更改完，只运行 lint 和 typecheck，确保没有报错。我会自己来验证界面和交互。
