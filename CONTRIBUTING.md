# 贡献指南

简体中文 | [English](./CONTRIBUTING.en.md)

感谢你愿意为 vue-layerx 做贡献！提交前请花几分钟读完本指南。

## Issue

- 先搜索 [已有 Issues](https://github.com/xuyimingwork/vue-layerx/issues) 和 [文档](https://vue-layerx.js.org/)。
- Bug 请注明 vue-layerx、Vue、弹窗组件库的版本，并附**最小复现**。可以用 README 顶部的 Playground 改，也可以提供 StackBlitz 或仓库链接。
- 功能建议请先描述使用场景。部分设计是刻意取舍，可先看 [ADR](./docs/adr/README.md)。

## Pull Request

- 从 `main` 切分支，PR 提回 `main`。
- 新功能请先开 Issue 讨论；Bug 修复请在 PR 中注明 `fix #xxx`。
- 新功能或修复都需要附带测试。
- 同一份 `dist` 同时运行在 Vue 2.7 和 Vue 3 上，请确认两端行为一致。版本分端放在 `src/compat/vue2|vue3`、`src/runtime/host/vue2|vue3`；渲染策略放在 `src/runtime/render/nested.ts` 与 `teleport.ts`。bound node 的 vnode 在 `src/runtime/layer-vnode.ts`。业务文件不写 `isVue2`。
- 不引入运行时依赖。
- 改动公开 API 或行为时，同步更新：
  - `docs/shared/**`（用法三章、徽章、guide 目录与 llms 头的唯一源；改完跑 `pnpm docs:sync`）
  - 不要手改 `README` 三章区。用法 / 对比 / API 站点页与 `docs/.vitepress/api-ref-data.*.json` 为 gitignored 生成物，由 `docs:sync` / 文档构建写出
  - 增删指南页时改 `docs/shared/guide-toc.json`（同时驱动侧栏、`bundle:docs`、llms 索引）；Agent 前言改 `docs/shared/llms-header.md` + `llms-pitfalls-brief.md` / `llms-pitfalls-detail.md`；根目录 `llms.txt` / `llms-full.txt` 为 gitignored 生成物（`docs:sync` / 文档构建 / npm 发布时写出）
  - 文内交互示例改 `docs/examples/**`；用法章用 `<!-- demo: id -->`（可紧跟 `###` / `####` 或段落旁），站点会扩成最近标题旁「试一试」右侧抽屉。每个 demo 须证明相邻小节主张（可感知差分），并在 `docs/.vitepress/theme/demo-registry.ts` 登记（`bundle:docs` 也从这里读取示例入口）；同一大节可拆多个入口
  - `CHANGELOG.md` 的 `Unreleased` 小节
- README 徽章区只改 `docs/shared/readme-badges.md`。
- 提交信息遵循 [Conventional Commits](https://www.conventionalcommits.org/)（`feat` / `fix` / `docs` / `refactor` / `test` / `chore` …）。破坏性变更用 `!` 并写 `BREAKING CHANGE:`。`release:` 前缀保留给发版。

## 开发环境

需要 Node.js 20+ 与 pnpm 9：

```bash
pnpm install   # 同时启用 .githooks：提交 README 时自动更新目录
```

项目未配置 ESLint / Prettier，请与周边代码保持一致：2 空格缩进、单引号、无分号。

## 常用脚本

```bash
pnpm test                    # 单元测试短名（→ test:unit）
pnpm test:unit               # 单元测试 + 整库 typecheck（源码）
pnpm typecheck               # 仅库源码 tsc（test:unit 已包含）
pnpm build                   # 构建 dist/
pnpm test:integration:vue3   # Vue 3 集成测试（消费 dist，需先 build；短名 test:integration）
pnpm test:integration:vue3vapor  # Vue 3.6 Vapor 集成测试（消费 dist，需先 build）
pnpm test:integration:vue2   # Vue 2.7 集成测试（消费 dist，需先 build）
pnpm test:integration:all    # 先 build，再并行 vue3 + vue3vapor + vue2
pnpm test:ci                 # 与 CI 同门禁：typecheck ∥ integration:all ∥ coverage:all
pnpm bump:vue                # 把测试矩阵的 Vue 升到当前目标版本
pnpm demos:vue3              # Vue 3 + Element Plus 示例（短名 demos）
pnpm demos:vue2              # Vue 2.7 + Element UI 示例
pnpm demos:chat              # AI 聊天多宿主场景
pnpm demos:admin             # 后台管理多宿主场景
pnpm docs:dev                # 文档站（会先 docs:sync）
pnpm docs:sync               # 从 docs/shared 生成 README，以及 gitignored 的站点页 / llms.txt
pnpm docs:sync:check         # CI：shared 与已追踪的 README 是否一致
pnpm docs:llms               # 先 docs:sync，再确保包根 llms.txt / llms-full.txt（发布前也会跑）
pnpm docs:build              # 构建文档站，并写入 dist 内 llms 资源（.md 页）
```


提 PR 前请确保 `pnpm test:ci` 与 `pnpm docs:sync:check` 通过。

## 项目结构

```
src/            源码：api / config / runtime / shared / compat / types
tests-vue3/     Vue 3 集成测试
tests-vue3vapor/ Vue 3.6 Vapor 集成测试
tests-vue2/     Vue 2.7 集成测试
demos-vue3/     Vue 3 示例
demos-vue2/     Vue 2.7 示例
demos-chat/     AI 聊天多宿主场景示例
demos-admin/    后台管理多宿主场景示例
docs/           文档站与 ADR（用法三章源在 docs/shared；GitHub issue 正文源在 docs/issues）
```

`src/` 按数据流分层，只允许上层引用下层：

- `types` 只依赖 Vue 的类型
- `shared` 只依赖 `types`
- `compat` 只依赖 `types` 与 `shared`，只做 Vue API / 实例形状 / 框架语义抹平（`h`、`useAttrs`、`toValue`、`DEFAULT_CONTAINER_MODEL` 等）
- `config` 可依赖 `types`、`shared`、`compat`，不引用 `runtime`、`api`
- `runtime` 不引用 `api`。宿主桥接在 `runtime/host`，bound node vnode 在 `runtime/layer-vnode`，渲染策略在 `runtime/render`（`nested.ts` 嵌套树；`teleport.ts` Teleport + parking）
- `api` 在最外层，可以引用以上各层
- Vue 2.7 / 3 分端实现只放在 `compat` / `runtime/host` 的 `vue2` / `vue3` 目录；渲染策略放在 `runtime/render/nested.ts` 与 `teleport.ts`。各层 `index` 在加载时选一次实现

## 测试

- 单元测试写在源码旁的 `src/**/__test__/`。
- 集成测试按公开 API 分文件，**只消费 `dist`**。
- 用例命名使用 `should … when …`。

详见 [TESTING.md](./TESTING.md)。设计取舍见 [ADR](./docs/adr/README.md)。
