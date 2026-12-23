# ADR 0016：`defineLayer` 内容根判定

- **状态**：Accepted（已实现；取代 D0.10 / D5.4-A 的**探测通道**，不改变「仅内容根可 define」目标）
- **日期**：2026-12-17；**修订**：2026-12-23（探测改为仅 slot，废止 prop ∩ slot）
- **关联**：[ADR 0008](./0008-vue-2-7-adaptation.md) D5.4 / D0.10（内容根标记）；[ADR 0005](./0005-content-self-contained-close-on.md)（`defineLayer`）；实现位点 [`layer-content.ts`](../../src/shared/layer-content.ts)（`markLayerContent` / `isLayerContent`）、[`vue3/use-layer-view-render.ts`](../../src/compat/vue3/use-layer-view-render.ts) / [`vue2/use-layer-view-render.ts`](../../src/compat/vue2/use-layer-view-render.ts)（注入 mark）、[`layer-view.ts`](../../src/runtime/layer-view.ts) / [`layer-define.ts`](../../src/runtime/layer-define.ts)（`provideLayerDefine`）

---

## 背景

`defineLayer` 只能在 **layerx 直接渲染的内容根** 上注册（title / `closeOn` / `LayerTemplate`→容器插槽）。页内复用或内容子树里的误调用必须 `exists === false`。

现状（ADR 0008 D5.4-A / D0.10）：渲染 content 时在占位 vnode 上挂私有 Symbol `LAYER_CONTENT`；`defineLayer` 用 `isLayerContent(getCurrentInstance())` 读该标记。

```ts
// 渲染
h(content.component, markLayerContent({ ...props, key }))

// 判定
vnode.props?.[LAYER_CONTENT] === true   // Vue 3
$vnode.data?.[LAYER_CONTENT] === true   // Vue 2.7（刻意不进 data.props / attrs）
```

问题：`h` 的目标若是 `defineAsyncComponent` 包装层，标记落在 **AsyncWrapper** 上；真正跑 `setup` / `defineLayer` 的是 resolve 后的内层实例，读不到 mark → `exists === false`，title / footer 丢失。透明 HOC（外层被 mark、内层写 `defineLayer`）同构失败。

`demos-chat` 曾用 `defineAsyncComponent` + `import.meta.glob` 踩中（Symbol mark 落在 AsyncWrapper）；本 ADR 落地后 async + `defineLayer` 为支持路径，demo 可继续用 async 展示。

约束（沿用 D5.4）：

1. **仅内容根**：不能变成「LayerView 子树任意 `defineLayer` 都生效」（否决当年放宽子树）。
2. **不为探测污染业务 API**：禁止普通业务 prop / emit 名、禁止挤占 `closeOn` / 容器插槽协议。允许走「可被 async / HOC 转发」的保留名字符串。探测标记不得进入 attrs fallthrough（避免 fragment 根告警与 DOM 污染）。
3. **尽量不依赖 Vue 内部 API**作为主路径：含 `@internal` 字段（如 `type.__asyncLoader`），以及 **`getCurrentInstance`**（官方定位为进阶 / 库用，返回内部实例；本 ADR 将其计为内部 API）。`defineLayer` 门闩 / latter-wins 用公开的 `getCurrentScope()`，不作为新开探测通道的理由去叠加更多内部字段。
4. Vue 3 与 2.7 **语义同构**。

对用户干扰的预期边界：

- **普通 content 作者**（直接写 `defineLayer`）：探测应不可见，无额外声明。
- **透明包装作者**：可要求文档化转发契约；不得逼业务 SFC 声明框架 `emits` / 业务 prop。

---

## 问题

1. 用什么通道让 **async 内层 / 透明 HOC 内层** 仍能识别「我是 layerx 渲染的内容根」？
2. 该通道被误转发到深层时，如何把误伤压到可接受？
3. 是否保留 vnode Symbol mark，还是替换探测方式？

---

## 备选

评判维度（同等权重；✓ / ✗）：

| 维度 | 口径 |
|------|------|
| **根唯一** | 子树误调 `defineLayer` → `exists === false`（非「LayerView 下任意生效」） |
| **不易误用** | 单通道透传 / 业务 API·DOM 污染 / 作者额外声明等不易误伤或踩坑 |
| **不依赖私有 API** | 探测不经 `getCurrentInstance` 读内部实例，不读 `@internal`（如 `__asyncLoader`）；`useAttrs` / `useSlots` / `inject` / setup 下发的 `emit` 算公开。 |
| **支持异步组件** | `defineAsyncComponent` 内层 `defineLayer` 可读到内容根 |
| **支持 HOC** | 透明包装内层写 `defineLayer` 可生效（须合理转发） |

| | 方案 | 根唯一 | 不易误用 | 不依赖私有 API | 支持异步组件 | 支持 HOC | 备注 |
|--|------|:------:|:--------:|:--------------:|:------------:|:--------:|------|
| **A** | 维持 vnode Symbol mark | ✓ | ✓ | ✗ | ✗ | ✗ | 现状；GCI → vnode / `$vnode.data` |
| **B** | 仅私有 props/attrs | ✗ | ✗ | ✓ | ✓ | ✓ | `useAttrs` 可读；`$attrs` 易误伤 |
| **C** | 仅内部 slot | ✗ | ✗ | ✓ | ✓ | ✓ | `useSlots` 可读；整包 `$slots` 易误伤 |
| **D** | 私有 prop ∩ 内部 slot | ✓ | ✓ | ✓ | ✓ | ✓ | 字符串 `VUE_LAYERX_CONTENT` 同名打 prop+slot；见 §1.1 |
| **E** | 穿透 `__asyncLoader` | ✓ | ✓ | ✗ | ✓ | ✗ | GCI + `@internal`；不修 HOC |
| **F** | provide + 单次认领 | ✗ | ✗ | ✓ | ✓ | ✓ | inject 公开；挡不住子树误调 |
| **G** | `emit` / `onXxx` 回调登记 | ✗ | ✗ | ✗ | ✓ | ✓ | 同 B 通道；composable 取 emit 常经 GCI |
| **H** | `LayerContentHost` / 自有 lazy | ✗ | ✗ | ✓ | ✓ | ✓ | 若靠 Host `provide`：与 F 同病，子树都能 inject；结构更重。若再加 `parent === Host` 收紧根唯一，则异步内层 / 透明 HOC 又会失败（见要点） |

### 方案要点

- **A**：根唯一、不易误用好，但异步 / HOC 失败；依赖 GCI。
- **B / G**：异步与 HOC 可过，根唯一与不易误用差（attrs / listener 透传常见）；G 另常依赖 GCI 取 `emit`。
- **C**：异步与 HOC 最顺的单通道，但整包 slots 转发即可误伤 → 根唯一 / 不易误用打叉。
- **D**：五维均可 ✓（`useAttrs` + `useSlots` 做 AND；误伤收到「双通道都转」）。Vue 2.7 同样走这两支公开 composable，**不**退回 GCI 读 vnode，**不**叠加 `__asyncLoader`。
- **E**：修官方 async，不修 HOC；私有 API 最重 → 否决。
- **F**：私有 API 与透传最好，根唯一 / 不易误用失败；本轮不做认领兜底。
- **H**：Host 只解决「谁提供边界 / 库内 lazy」；**裸 `provide` 做不到根唯一**（内嵌误调同样能 inject，与 F 相同）。要用 `parent === Host`（或等价「仅直接子代」）才能根唯一，则 async 内层、透明 HOC 的 parent 不再是 Host，异步 / HOC 维会打叉——不能五维通吃。故 H 非本轮探测银弹，仅可作后续结构增强。

---

## 决策

初版（2026-12-17）取 **D**：私有 prop 标记 **∩** 内部 slot。attr 标记会进入 Vue fallthrough：fragment 内容根在开发环境告警，单元素根可能落到 DOM。2026-12-23 修订为 **C**：只保留内部 slot。

取 **C**：渲染 content 时只注入 noop slot `VUE_LAYERX_CONTENT`；`defineLayer` 用 `useSlots()` 判定。废止「仅 vnode Symbol mark」与「prop ∩ slot」。**H 不能单靠 Host `provide` 做根唯一**（与 F 同构）；加直接子代约束又会牺牲异步 / HOC，故不取。**不做单根认领**（同 setup 内多次 `defineLayer` 仍沿用既有 latter-wins warn）。

「不依赖私有 API」：Vue 3 / 2.7 均用 `useSlots`；`getCurrentInstance` 不参与探测与 `defineLayer` 注册；latter-wins `WeakSet` 用 `getCurrentScope()`；不新开 `__asyncLoader` 等 `@internal`。

C 在初版五维表上根唯一 / 不易误用为 ✗，理由是「整包 `$slots` 转发即可误伤」。修订接受该剩余风险：普通 SFC 默认不把父级具名 slots 传给子组件；整包转发主要出现在透明 HOC / render 包装。attrs 通道的 fallthrough 告警对普通作者更常见，优先去掉。

### 1. 探测（通道）

```text
isLayerContent ⇔ hasMarkSlot(…)
```

| 场景 | 仅 slot | 仅 prop | prop ∩ slot |
|------|---------|---------|-------------|
| 官方 `defineAsyncComponent`（转发 slots） | ✓ | ✓ | ✓ |
| 透明 HOC（转发 slots） | ✓ | 仅 attrs 不够 | 须两通道 |
| 只整包转发 `$slots` | 误伤 | — | 挡住 |
| 只 `v-bind="$attrs"` | — | 误伤 | 挡住 |
| 深层业务子组件（默认拿不到父 slots） | — | — | — |

读路径：`useSlots`（公开）。**不**再读 `useAttrs`，也**不**再往 content vnode 注入 `VUE_LAYERX_CONTENT` prop。

### 1.1 标记选型

#### （1）键形态：Symbol vs 字符串

槽名需能被模板 `v-for="(_, name) in $slots"` 与 Vue 2.7 `scopedSlots` 枚举 / 转发，取**字符串**。

#### （2）名字

**取 `VUE_LAYERX_CONTENT`。** 全大写 + 前缀，降低撞业务槽名；JS 侧无需括号键。

#### （3）取值与读法

| 通道 | 注入 | 判定 |
|------|------|------|
| slot | `VUE_LAYERX_CONTENT: () => null`（noop；不进 `LayerTemplate` / 容器插槽协议） | `useSlots()` 上键存在 |

文档写明：勿占用该插槽名。

```ts
// 渲染（示意）
const { props: markedProps, slots: markedSlots } = markLayerContent(
  { ...props, key },
  slots,
)
h(content.component, markedProps, markedSlots)

// markLayerContent → {
//   props,  // 不注入探测 prop
//   slots: { ...slots, VUE_LAYERX_CONTENT: () => null },
// }

// 判定（示意）
hasMarkSlot  // 键为 'VUE_LAYERX_CONTENT'
```

#### （4）Vue 2.7

- **同一键名、同一 slot 语义**；读路径是 `useSlots`（不经 GCI 读 `$vnode.data`）。
- 渲染：noop slot 转为 `scopedSlots`。
- **不要**再只查旧的 `data[Symbol]`，也**不要**再把探测标记放进 `attrs`。

### 2. 替换范围

- 废止 D5.4-A / D0.10「仅 `LAYER_CONTENT` mark」主路径。
- 废止初版 **prop ∩ slot**；不再注入 / 读取 attrs 标记。
- **不**采用 E、裸 F、单独 B/G、本轮 H 作为主路径；**不**做跨实例单根认领。

### 3. 文档与 demo

- `defineAsyncComponent` + 内容内 `defineLayer` 列为支持路径；触发器侧仍可 `await import` 表现 loading。
- `demos-chat` 可用 async 作 showcase（证明修复）。
- **普通作者**：无额外 API；勿占用 `VUE_LAYERX_CONTENT` 作为自有插槽名。
- **透明 HOC**：原样转发 slots（含该键）；勿再转给业务子组件。

### 4. 非目标（本版不做）

- 自研 `lazyContent()` / 强制 `LayerContentHost`（可另开 ADR）
- 单独以 `emit` / `onVueLayerxDefine` 做内容根判定
- 放宽为「只要 `inject(LAYER_DEFINE_KEY)` 即可 define」
- 跨实例单根认领 / provide 认领兜底
- 为堵住「整包转发 slots」再叠加 attrs / provide 令牌

---

## 后果

| 项 | 影响 |
|----|------|
| Breaking | 是（探测通道变更）。无公开 API 形参变化。透明 HOC 改为转发 slots 即可；仅转发 attrs 仍不够。整包转发 slots 的后代若再 `defineLayer`，可能被当成内容根 |
| 普通 content 作者 | 无感；fragment 根不再因探测 attr 告警，标记也不再落到 DOM |
| Async + `defineLayer` | 预期仍有效 |
| 透明 HOC + `defineLayer` | 转发 slots 即可 |
| 误伤 | 普通嵌套默认拿不到父 slots；整包转发 `$slots` 仍可能误伤 |
| 测试 | async + `defineLayer` title；HOC 转发 slots 成功；仅 attrs → `exists === false`；整包转发 slots 的后代 → `exists === true` |
| ADR 0008 D5.4 | 目标不变；**探测实现**以本篇为准 |

---

## 决策记录

| 项 | 结论 |
|----|------|
| 探测 | **C**：仅 slot（2026-12-23 修订；初版曾取 D：prop ∩ slot） |
| 键形态 | **字符串**（不取 Symbol） |
| 标记名 | **`VUE_LAYERX_CONTENT`**（noop slot） |
| attrs / DOM | **不**再注入探测 attr；无 fallthrough 告警、不落 DOM |
| 读法 | `useSlots()`（setup 内） |
| 单根认领 | **否** |
| `getCurrentInstance` | 计为内部 API；**不参与**内容根探测与 `defineLayer` 注册 |
| `@internal`（如 `__asyncLoader`） | 主路径否决（E） |
| 仅 props、仅 emit | 否 |
| provide 作唯一探测 | 否 |
| `LayerContentHost` 本轮 | 否 |
| 状态 | Accepted（已实现） |
