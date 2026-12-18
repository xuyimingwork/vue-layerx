# ADR 0017：页内嵌入 content 与声明式 `<LayerView>`

- **状态**：Draft（未定稿，形态已收敛至声明式 `<LayerView>`，细节待评审）
- **日期**：2026-12-18
- **关联**：[ADR 0001](./0001-legacy-monolith-progressive-adoption.md)（`LayerNoContainer`：无外壳容器，**不**渲染容器插槽）；[ADR 0005](./0005-content-self-contained-close-on.md)（`defineLayer` / content 自洽）；[ADR 0016](./0016-content-root-props-and-slots.md)（内容根标记）；实现复用现有 `useLayerBound` 合并管线、`LAYER_VIEW_KEY` bridge、`markLayerContent` 与 `LayerTemplate`

---

## 背景与本质痛点

在 Vue 的标准组件模型中，结构控制权是严格自上而下的（父组件接管所有插槽出口）。但在中后台实际开发中，常出现结构性错位：

1. **父组件（如 `PageLayout`）仅承担纯粹的布局职责**，持有 `#default`（主区）与 `#toolbar` / `#footer`（操作区）等兄弟插槽；
2. **真正的业务闭环（表单状态、校验、loading、按钮禁用条件）内聚在 `#default` 里的业务组件（如 `UserDetail`）中**；
3. 由于身处 `#default` 插槽内部，该业务组件无法跨越父组件边界去填充兄弟插槽，开发者往往被迫把状态和操作按钮提升（Lifting State Up）到父组件，破坏业务组件的高内聚，或割裂其在「弹窗」与「页内布局」双宿主间的复用能力。

今天只有 overlay 路径能接住 `defineLayer` 与 `LayerTemplate`：

| 宿主 | `layer.exists` | `defineLayer` props（如 `title`） | `LayerTemplate` 行为 |
|------|----------------|-----------------------------------|----------------------|
| Dialog / Drawer 等（`createLayer` + `open`） | `true` | ✓ 投向容器 | 投到容器具名插槽 |
| 页内裸挂 `<UserDetail />` | `false` | ✗ 无落点 | 仅 `visible-outside` **就地**渲染，无投递 |

`visible-outside` 解决的是「气泡 / 卡片内按钮就地保留」，**无法**将操作区投递到 Layout 的独立插槽；`LayerNoContainer` 也无外壳可承接，容器插槽不渲染。

**目标诉求**：在不破坏父级布局主权的前提下，允许嵌入 `#default` 的业务组件向外声明对容器的期望（含 `props` 与具名 `slots`）；同一份带 `defineLayer` + `LayerTemplate` 的业务组件无需任何修改，即可在「弹窗」与「页内布局」间无缝切换。

---

## 演进与收敛方向

在探索页内承载形态时，经历了三步收敛：

```text
1. Content + Slot 配对组件  → 只救回 slots，因 Layout 在库外，defineLayer 的 container props 丢失
        ↓
2. Container + Content :is  → 库渲染壳并闭包配对，补回整面 container，但平级双组件存在结构割裂与渲染时序隐患
        ↓
3. 声明式 <LayerView />      → 去掉新造词表，直接消费统一的 { container, content } 模型（当前拟定方向）
```

### 为什么收敛到声明式 `<LayerView>`？

1. **词表零膨胀**：不再引入 `Link`、`Slot`、`Outlet`、`Portal` 等新概念，直接复用库内既有的核心模型（`container` + `content` 组成一个 `Layer`，其渲染载体即为 `LayerView`）。
2. **完整接住 `defineLayer` 能力**：由 `<LayerView>` 渲染 `container`（如 `PageLayout`），业务组件内部 `defineLayer({ props: { title } })` 与 `<LayerTemplate name="footer">` 全部走标准合并管线落到 `PageLayout` 上，不再阉割 `props`。
3. **与命令式路径内核同构**：
   - **命令式路径**：`createLayer(Container)` → `useLayer(Content)` → `open()` → 动态挂载内部运行态 `LayerView`
   - **声明式路径**：`<LayerView :container="..." :content="..." />` → 就地渲染同一套配置管线

---

## 拟定形态与用法

### 1. 基础声明式写法

```vue
<script setup lang="ts">
import { LayerView } from 'vue-layerx'
import PageLayout from './PageLayout.vue'
import UserDetail from './UserDetail.vue'
</script>

<template>
  <LayerView
    :container="{ component: PageLayout, props: { fixed: true } }"
    :content="{ component: UserDetail, props: { orderId, onSaved } }"
  />
</template>
```

### 2. 配合 `<LayerTemplate>` 投递额外插槽（复用现有机制）

页面侧若需向 `PageLayout` 或 `UserDetail` 补充模板插槽，可通过 `ref` 将组件实例传给 `<LayerTemplate :to="viewRef">`，与 `LayerInstance` 用法对齐：

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { LayerView, LayerTemplate } from 'vue-layerx'
import PageLayout from './PageLayout.vue'
import UserDetail from './UserDetail.vue'

const viewRef = ref()
</script>

<template>
  <LayerView
    ref="viewRef"
    :container="{ component: PageLayout }"
    :content="{ component: UserDetail, props: { orderId } }"
  />

  <LayerTemplate :to="viewRef" container name="header">
    <Breadcrumb />
  </LayerTemplate>
</template>
```

---

## 语义与边界约定（保持克制）

1. **纯声明式定位（无状态机）**：
   - 声明式 `<LayerView>` 不内置 `visible` / `open` / `confirm` 状态机，不暴露 `ref.open()` 方法（避免退化回「预埋组件 + 命令式调用 ref」的传统反模式，也避免 `visible` 与 `open` 双真相源冲突）。
   - 显隐完全由外部控制（如原生 `v-if`），或通过 `container.props` 透传给容器。
2. **不注入容器 `v-model` 显隐绑定**：声明式模式下不自动绑定 `modelValue` / `value`（适配 `PageLayout` 这类普通布局容器）。
3. **`closeOn` 行为**：无会话关闭概念，`defineLayer` / `content` 中的 `closeOn` 默认忽略；业务事件通过 `content.props.onXxx` 直接向上通知页面。
4. **渲染方式**：就地渲染在当前组件树内，不挂载 `document.body` portal，天然继承当前组件树上下文。
5. **暂不拆分为独立 npm 包**：与 `defineLayer`、`LayerTemplate` 及 `useLayerBound` 合并管线深度同构，内置于 `vue-layerx` 保持概念与体积最简。

---

## 否决方案与顾虑（G1 ~ G11）

| 编号 | 否决方案 | 否决原因 |
| :--- | :--- | :--- |
| **G1** | 复用 `createLayer(PageLayout)` + `open` | 引入遮罩、会话、`visible` 与 `body` portal 过重心智，与「页面分区」定位错位 |
| **G2** | 暴露 `instance.View` 始终 `visible` | 仍耦合 `LayerInstance` 状态机，易与 `open()` 冲突 |
| **G3** | 包裹式 `<ContentHost><PageLayout /></ContentHost>` | 在用户手写的 Layout 外再包一层无协议壳，破坏树结构直觉 |
| **G4** | 全局单例 `<LayerContent>` + `<LayerContent.Slot>` | 无法区分同页多个业务实例，兄弟节点无法靠 DOM 祖先配对 |
| **G5** | 工厂钉死组件 `createX(UserDetail)` | 切换 `:is` 不便，易产生 `Detail` 与 `UserDetail` 双名心智负担 |
| **G6** | 静态别名 `Content.Toolbar` / `Content.Footer` | 插槽名为动态业务字符串，API 无法穷举 |
| **G7** | 另起一套投递注册协议 | 双轨实现增加维护成本，必须复用 `LAYER_VIEW_KEY` 与 `useLayerBound` |
| **G8** | 使用 Vue 原生 `<Teleport to="...">` | 要求内容组件硬编码目标 DOM 选择器，剥夺父组件布局主权，且存在 DOM 挂载时序竞态与 Vue 2.7 兼容问题 |
| **G9** | `createLayerLink()` 返回 `{ Content, Slot }` | Layout 在库外导致 `defineLayer` 的 container `props` 丢失，只能救回 `slots`，出现能力断层 |
| **G10** | 平级双组件 `<Container :is>` + `<Content :is>` | 模板上扁平兄弟与实际父子嵌套不符，且存在两组件先后挂载导致的双次渲染时序问题 |
| **G11** | 给 `<LayerView>` 暴露 `ref.open()` 方法 | 会混杂命令式会话状态机与声明式渲染，退化回预埋组件反模式，引发双真相源与 SSR/挂载前调用时序问题 |

---

## 待定项（定稿前需确认）

| 项 | 待定内容 |
| :--- | :--- |
| **1. 内部与公开命名隔离** | 公开组件占用 `LayerView` 后，内部弹层运行时的 `createLayerView`（`src/runtime/layer-view.ts`）需重命名（如 `createLayerRuntimeView` / `LayerOverlayView`）以避开命名冲突 |
| **2. Props 书写便利性** | 除标准的 `:container="{ component, props }"` / `:content="{ component, props }"` 外，是否支持简写（如直接传组件 `:container="PageLayout"`）或透传 `:adapter` prop |
| **3. 槽名重映射场景** | 当 `UserDetail` 投递 `#footer` 而 `PageLayout` 插槽名为 `#toolbar` 时，是推荐用户直接传 `:adapter` 处理，还是需要额外的声明式映射能力 |
| **4. 工厂预设与声明式结合** | `createLayer(PageLayout, defaultConfig)` 是否需要提供衍生声明式组件的能力（如 `useDialog.View`），还是保持 `<LayerView>` 独立配置即可 |
| **5. Vue 3.6 Vapor 关联边界** | 声明式 `<LayerView>` 天然位于当前组件树内，无动态 `createApp` 桥接问题；未来若需解决命令式路径在 Vapor 下的宿主挂载，是否另立 `<LayerHost />` ADR 独立探讨，不混入本篇 |

---

## 后果

- **正向**：打通 `#default` 业务闭环向父级容器导出 `props` 与 `slots` 的完整通道；同一业务组件实现 Dialog / Drawer / PageLayout 三宿主零修改复用；零新增 API 词汇，配置心智大一统。
- **负向**：公开组件增加了 `<LayerView>`；文档需补充「命令式弹层（`createLayer`）」与「声明式嵌合（`<LayerView>`）」的场景选型指南。
- **不会**：不会替代 `createLayer` 弹层能力；不会让 `<LayerView>` 承担命令式 `open/confirm` 会话状态机。
