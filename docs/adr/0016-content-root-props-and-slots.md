# ADR 0016：`defineLayer` 内容根判定

- **状态**：Accepted（已实现；取代 D0.10 / D5.4-A 的**探测通道**，不改变「仅内容根可 define」目标）
- **日期**：2026-12-17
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
2. **不为探测污染业务 API**：禁止普通业务 prop / emit 名、禁止挤占 `closeOn` / 容器插槽协议。允许走「可被 async / HOC 转发」的保留名字符串；**偶发 fallthrough 到 DOM 可接受**（不为此退回 Symbol）。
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

取 **D**：私有 prop 标记 **∩** 内部 slot。废止「仅 vnode Symbol mark」作为唯一判定。五维表上 D 为唯一全 ✓；C 是最接近的简化解（根唯一 / 不易误用为 ✗）。**H 不能单靠 Host `provide` 做根唯一**（与 F 同构）；加直接子代约束又会牺牲异步 / HOC，故本轮不取。**不做单根认领**（根约束交给 AND；同 setup 内多次 `defineLayer` 仍沿用既有 latter-wins warn）。

「不依赖私有 API」：Vue 3 / 2.7 均用 `useAttrs` / `useSlots` 做 AND；`getCurrentInstance` 不参与探测与 `defineLayer` 注册；latter-wins `WeakSet` 用 `getCurrentScope()`；不新开 `__asyncLoader` 等 `@internal`。

### 1. 探测（通道）

```text
isLayerContent ⇔ hasMarkProp(…) && hasMarkSlot(…)
```

| 场景 | 仅 slot | 仅 prop | prop ∩ slot |
|------|---------|---------|-------------|
| 官方 `defineAsyncComponent`（转发 props + slots） | ✓ | ✓ | ✓ |
| 透明 HOC（两通道原样下传） | ✓ | ✓ | ✓ |
| 只整包转发 `$slots` | 误伤 | — | **挡住** |
| 只 `v-bind="$attrs"` | — | 误伤 | **挡住** |
| 深层业务子组件（默认两通道都拿不到） | — | — | — |

读路径：`useAttrs` ∩ `useSlots`（公开）；避免为探测挖 `@internal`。少转一条通道不足以冒充内容根。**只读 attrs，不对「误声明同名 prop」做 props 兜底**——声明则 attrs 无该键 → 探测失败（作者踩坑；文档禁止占用）。

### 1.1 标记选型（在 D 内部衡量）

要定三件事：**键形态**、**名字**、**prop / slot 是否同名**；另定 **取值** 与 **读法**。

#### （1）键形态：Symbol vs 字符串

| | Symbol（现状 `LAYER_CONTENT`） | 字符串 |
|--|-------------------------------|--------|
| 官方 async `createInnerComp` 拷 props | ✓（整包 props） | ✓ |
| 进 `useAttrs()` / `$attrs` | ✗（attrs 以 string 键为主；Symbol 不在 fallthrough 契约里） | ✓ |
| 惯用 HOC `v-bind="$attrs"` | 易假阴性 | ✓ |
| 模板 `v-for="(_, name) in $slots"` | Symbol 槽名通常枚举不到 | ✓ |
| 落 DOM（单元素根 + inheritAttrs） | 基本不落 | 可能多一个 attr（可接受，见下） |
| 双副本 / 多包 Symbol 不等 | 有（D0.18 已文档化） | 无 |
| 与「不依赖 GCI 读 vnode」 | 往往仍要 GCI 读 `vnode.props` | 可用 `useAttrs` |

**取字符串。** D 的 HOC / 公开读路径建立在 attrs+slots 上；Symbol 在「能转发」上反而拖后腿，只适合旧 A（故意不进 attrs）。

Prop 侧若改用 listener（`onVUE_LAYERX_CONTENT`）本质仍是字符串 attrs，且与 `closeOn` 绑 listener 抢心智、undeclared emit 噪音 → **不作 prop 侧首选**（仍允许实现细节等价，但不写进协议名）。

#### （2）名字候选

| 候选 | 撞业务名 | DOM / DevTools | 槽名 `v-for` | 评价 |
|------|:--------:|:--------------:|:------------:|------|
| `VUE_LAYERX_CONTENT` | 低（全大写 + 前缀） | 偶发可见 | ✓ | **首选**：一眼框架保留名；JS 里稳定 camel 无需括号键（若坚持此字面量） |
| `vueLayerxContent` | 中 | 同左 | ✓ | 易被当成普通业务 camelCase prop |
| `vue-layerx-content` | 低～中 | DOM 更像普通 attr | ✓（字符串名） | 模板友好；JS 侧常要 `attrs['vue-layerx-content']`，和库内其它常量风格不一定统一 |
| `__vueLayerxContent` | 低 | 同左 | ✓ | 双下划线「私有」约定；略丑，且无强于全大写 |
| `\0vue-layerx-content` | 极低 | 怪 | 部分枚举/工具不友好 | 过度设计，槽名调试差 |

**取 `VUE_LAYERX_CONTENT`。**  
落 DOM：内容根是组件；单元素根时最多多一个无功能 attr，**可接受**，不为此退回 Symbol，也不强制作者 `inheritAttrs: false`（指南可提一句即可）。

#### （3）prop 与 slot 是否同名

| | 同名 `VUE_LAYERX_CONTENT` | 分名（如 prop=`VUE_LAYERX_CONTENT`，slot=`VUE_LAYERX_CONTENT_SLOT`） |
|--|--------------------------|---------------------------------------------------------------------|
| 实现 / 文档 | 一个常量 | 两个常量 |
| 误伤 | 须两通道都带**同一逻辑标记** | 同左（仍是 AND） |
| 撞名 | 业务极少同时占用同名 prop **且** 同名 slot | 略更分散，收益有限 |

**取同名。** AND 已经约束「两通道都在」；再拆名字收益小。

#### （4）取值与读法

| 通道 | 注入 | 判定 |
|------|------|------|
| prop（经 attrs） | `VUE_LAYERX_CONTENT: true`（布尔即可） | **仅** `useAttrs()` 上键存在且为 truthy（勿依赖 DOM 上的 `"true"` 字符串） |
| slot | `VUE_LAYERX_CONTENT: () => null`（noop；不进 `LayerTemplate` / 容器插槽协议） | `useSlots()` 上键存在 |

**不对 props 声明做兼容。** 未 declare 时标记在 `useAttrs()`；若作者把 `VUE_LAYERX_CONTENT` 写进 `props` / `defineProps`，键离开 attrs → AND 失败 → `exists === false`。文档写明：勿占用该名（勿声明为业务 prop / 插槽）。

```ts
// 渲染（示意）
const { props: markedProps, slots: markedSlots } = markLayerContent(
  { ...props, key },
  slots,
)
h(content.component, markedProps, markedSlots)

// markLayerContent → {
//   props: { ...props, VUE_LAYERX_CONTENT: true },
//   slots: { ...slots, VUE_LAYERX_CONTENT: () => null },
// }

// 判定（示意）
hasMarkProp && hasMarkSlot  // 两键均为 'VUE_LAYERX_CONTENT'
```

#### （5）Vue 2.7

- **同一键名、同一 AND 语义**；读路径同样是 `useAttrs` ∩ `useSlots`（不经 GCI 读 `$vnode.data`）。
- 渲染：经 `toPlatformVNodeData` 后字符串标记进 `attrs`；noop slot 经 `toPlatformSlots` → `scopedSlots`。
- **不要**再只查旧的 `data[Symbol]`。
- 若实测 2.7 async 对 attrs 转发不足，允许 compat 加等价存放，但**对外协议名仍是 `VUE_LAYERX_CONTENT`**。

### 2. 替换范围

- 废止 D5.4-A / D0.10「仅 `LAYER_CONTENT` mark」主路径；可删除或内联旧 `markLayerContent`。
- **不**采用 E、裸 F、单独 B/C/G、本轮 H 作为主路径；**不**做跨实例单根认领。
- G 若出现，只可作为 D 中 prop 侧的 listener 形态，仍须与 slot **AND**。

### 3. 文档与 demo

- `defineAsyncComponent` + 内容内 `defineLayer` 列为支持路径；触发器侧仍可 `await import` 表现 loading。
- `demos-chat` 可用 async 作 showcase（证明修复）。
- **普通作者**：无额外 API；勿占用 `VUE_LAYERX_CONTENT` 作为自有 prop / 插槽名（**勿** `defineProps` / Options `props` 声明该键）。
- **透明 HOC**：原样转发 attrs 与 slots（含该键）；勿再转给业务子组件。
- 偶发 fallthrough 到 DOM：**可接受**；不强制 `inheritAttrs: false`。

### 4. 非目标（本版不做）

- 自研 `lazyContent()` / 强制 `LayerContentHost`（可另开 ADR）
- 单独以 `emit` / `onVueLayerxDefine` 做内容根判定
- 放宽为「只要 `inject(LAYER_DEFINE_KEY)` 即可 define」
- 跨实例单根认领 / provide 认领兜底

---

## 后果

| 项 | 影响 |
|----|------|
| Breaking | 是（探测通道变更）。无公开 API 形参变化；依赖「仅 Symbol mark」的极端自定义包装可能行为变化 |
| 普通 content 作者 | 无感 |
| Async + `defineLayer` | 预期修复 |
| 透明 HOC + `defineLayer` | 预期修复（须转发两通道） |
| 误伤 | 单通道透传不够；靠 prop ∩ slot 收窄 |
| 测试 | 增：async + `defineLayer` title；HOC 双通道成功；仅 slot / 仅 attrs → `exists === false` |
| ADR 0008 D5.4 | 目标不变；**探测实现**以本篇为准 |

---

## 决策记录

| 项 | 结论 |
|----|------|
| 探测 | **D**：prop **∩** slot |
| 键形态 | **字符串**（不取 Symbol；不取 listener 作 prop 主协议） |
| 标记名 | **`VUE_LAYERX_CONTENT`**（prop 与 slot **同名**；值 `true` / noop slot） |
| 落 DOM | 可接受，不为此改回 Symbol |
| 读法 | `useAttrs()` ∩ `useSlots()`（setup 内；**只认 attrs，不对 props 声明兜底**；勿声明同名 prop） |
| 单根认领 | **否** |
| `getCurrentInstance` | 计为内部 API；**不参与**内容根探测与 `defineLayer` 注册 |
| `@internal`（如 `__asyncLoader`） | 主路径否决（E） |
| 仅 props、仅 slots、或仅 emit | 否 |
| provide 作唯一探测 | 否 |
| `LayerContentHost` 本轮 | 否 |
| 状态 | Accepted（已实现） |
