# Architecture Decision Records

本目录记录 vue-layerx 的重要设计决策。每篇 ADR 自洽，包含背景、备选方案、取舍与结论（或待定项）。

| ADR | 标题 | 状态 |
|-----|------|------|
| [0001](./0001-legacy-monolith-progressive-adoption.md) | 存量单体弹窗（UserDialog）渐进式接入 | Accepted（`LayerNoContainer`） |
| [0002](./0002-open-use-override-container-component.md) | `useX` / `open` 覆盖 `container.component` | Accepted（允许，无 warn） |
| [0003](./0003-reactive-layer-config.md) | Layer 配置响应式（MaybeRefOrGetter + store computed） | Accepted |
| [0004](./0004-merge-unknown-fields.md) | `mergeFragment` / 节点是否保留未知字段 | Accepted（白名单；扩展待定） |
| [0005](./0005-content-self-contained-close-on.md) | `defineLayer` 不暴露 `close`：关层经 content emit + `closeOn` | Accepted |
| [0006](./0006-instance-state-as-getters.md) | `LayerInstance` 状态用只读 getter：`visible` / `content` / `container` | Accepted |
| [0007](./0007-static-define-via-define-options.md) | 内容侧静态 define：`defineOptions` 优先于自研宏 / setup 内换 `LayerNoContainer` | Deferred（搁置） |
| [0008](./0008-vue-2-7-adaptation.md) | Vue 2.7 适配（无 Teleport；compat 分端；D0.19–22；前置 0009） | Accepted（已实现） |
| [0009](./0009-integration-tests-consume-dist.md) | Vue 3 集成迁独立包并只消费 dist | Accepted（已实现；0008 前置） |
| [0010](./0010-no-framework-before-close.md) | 不提供框架级 `onBeforeClose`：离开确认归壳 `beforeClose` + 内容 emit 前处理 | Accepted（刻意不做） |
| [0011](./0011-dollar-open-content-props-sugar.md) | `$open` / `$confirm`：内容 props 快捷打开（不改 `open`） | Accepted（已实现） |
| [0012](./0012-typed-content-container-props.md) | Content / Container props 类型推导 | Accepted（已实现） |
| [0013](./0013-close-on-confirmed-sugar.md) | `closeOn` 对象形糖：`{ confirmed: true }` ≡ always；`{}` 非法；inherit 等反馈 | Deferred（暂不实现） |
| [0014](./0014-plugin-system-global-control.md) | 插件体系与显式挂载的全局管控（`createLayerManager`） | Proposed（待讨论） |
| [0015](./0015-confirming-getter.md) | `LayerInstance` 暴露只读 `confirming`，区分 confirm 会话与普通 open | Accepted（已实现） |
| [0016](./0016-content-root-props-and-slots.md) | `defineLayer` 内容根判定 | Accepted（已实现） |
| [0017](./0017-compat-host-render-layers.md) | 拆开 compat：API 适配 / 宿主桥接 / 渲染策略 | Accepted（已实现） |
| [0018](./0018-render-strategy-directories.md) | 渲染策略目录按树形命名 | Accepted（已实现） |
| [0019](./0019-flat-render-and-layer-vnode.md) | 扁平渲染策略，并把 bound node 收成 vnode 工厂 | Accepted（已实现） |
