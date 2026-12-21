---
issue: 2
closed: true
status: completed
updated: 2026-12-21
vue: 3.6.0-rc.17
tests: 41
deferred: bindHost
upstream: vuejs/core#13687
---

# Roadmap: Vue Vapor Mode 适配（已完成）

## 背景

兼容 `createApp` + `vaporInteropPlugin` 的项目，让用户侧组件可逐步使用 Vapor。

首轮策略是渐进适配：**content → container → host**。

| 阶段 | 角色 | 结果 |
|------|------|------|
| P1 | content | `open` 的业务内容可为 Vapor |
| P2 | container | Dialog / Drawer 等壳可为 Vapor |
| P3 | host | `bindHost` 所在组件可为 Vapor：暂时不做 |

## 结论（面向使用者）

在 `createApp` + `vaporInteropPlugin` 的应用里，vue-layerx 的 API 可以按平时方式使用：`open` / `close` / `confirm`、`defineLayer`、插槽、`bindHost` 等行为不变。content 和 container 都可以写成 Vapor 组件。

有一处限制：调用 `useLayer` / `bindHost` 的组件需要保持非 Vapor。由于 [vuejs/core#13687](https://github.com/vuejs/core/issues/13687)，Vapor 组件无法向库提供宿主上下文，弹层因此不能自动继承该组件的 provide、插件等上下文。把页面壳、布局或 App 根留在 VDOM 即可。

## 策略与依赖

P1、P2 不依赖 Vapor 暴露组件实例。

P3 依赖上游为库提供可读的宿主上下文（实例、`appContext`、`provides` 或等价桥接 API）。当前官方立场是 Vapor 不向 userland 暴露通用组件实例树，`getCurrentInstance()` 在 Vapor `setup` 中返回 `null` 属于有意设计。在出现可用公开 API 之前，`bindHost` 的 Vapor host 适配暂时搁置。

## 里程碑

截至 2026-12-21：`tests-vue3vapor` 共 **41** 个用例，全部通过。

| 套件 | 用例 | 覆盖 |
|------|------|------|
| `vapor-content.test.ts` | 20 | P1 content 主路径 |
| `vapor-interop.test.ts` | 2 | `vaporInteropPlugin` 与 LayerApp 上下文共享 |
| `define-layer.test.ts` | 6 | Vapor content 上的 `defineLayer` |
| `vapor-container.test.ts` | 13 | P2 container，以及与 Vapor content 的 confirm 组合 |

CI 与 `test:integration:all` 已将 `tests-vue3vapor` 纳入门禁。

### P1 content — 已完成

- [x] open / close / reopen，宿主卸载时销毁
- [x] props 在 create / use / open 三层合并，getter 响应式更新，`content.component` 切换
- [x] emit 触发 `props.onXxx`，`closeOn` 关闭，`confirm` 的 resolve / reject
- [x] `layer.content` ref、`defineExpose`、用户 `props.ref` 串联
- [x] use / open 配置插槽，`LayerTemplate` 作用域插槽
- [x] `bindHost` 下的 inject（祖先 / host / app 插件）
- [x] `clone` 并行，`LayerNoContainer`，切换 container 时保留 Vapor 内部状态
- [x] `defineLayer`：Vapor content 的 `setup` 中可注册 `title`、getter 更新、`closeOn`、`LayerTemplate`；内容根判定走 attrs ∩ slot，不再依赖 `getCurrentInstance`
- [x] SFC 编译产物：插槽与 `defineLayer` footer 使用 `<script setup vapor>` 的 `.vue` 夹具做端到端验证
- [x] CHANGELOG：1.2.9 记录 Vapor 互通与集成测试；Unreleased 记录 Vapor content 上 `defineLayer` 的修复

### P2 container — 已完成

- [x] Vapor 外壳（Dialog / Drawer）基础渲染与 open / close；外壳夹具为 `<script setup vapor>` SFC
- [x] 插槽在 Vapor 外壳中渲染（`header` / `default` / `footer`，含 `LayerTemplate` 作用域插槽）
- [x] `model`（`v-model` / `update:modelValue`）双向同步，含自定义 model prop（如 `open`）
- [x] 容器 props 三层合并、getter 响应式更新、`layer.container` ref 与 `defineExpose`
- [x] `bindHost` 下 Vapor 外壳可 inject 祖先 / host
- [x] Vapor 外壳与 Vapor content 组合打开，`confirm` 流程可用
- [x] 切换外壳（`container.component` swap）时保留内容状态（Vapor content 与 VDOM 外壳互换，以及 VDOM content 在 Vapor 外壳间切换）
- [x] CHANGELOG：1.2.9 起 Vapor container 纳入集成测试门禁

### P3 host — 暂时不做

- [ ] 在 Vapor host 的 `setup` 中调用 `bindHost`，并桥接 Host 上下文（inject / `appContext`）
- [ ] 补充 Vapor host 集成测试

搁置原因：`bindHost` 需要读取当前 `setup` 所在组件的内部实例，才能继承 `provides`、插件上下文，并在宿主卸载时销毁弹层。Vapor 不暴露该实例，且 [vuejs/core#13687](https://github.com/vuejs/core/issues/13687) 确认这是有意设计。在官方提供面向库的宿主上下文 API 之前，本库不引入依赖内部字段的桥接实现。

当前约定：

- 调用 `useLayer` / `bindHost` 的 host 使用非 Vapor 组件。
- content、container 可以是 Vapor 组件。
- 上游若提供公开的宿主上下文 API，再单独立项做 P3。

## 非目标（本轮）

- 纯 `createVaporApp`（零 VDOM）
- Vapor host 上的 `bindHost`（见 P3）
