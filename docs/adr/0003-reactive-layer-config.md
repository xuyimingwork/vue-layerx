# ADR 0003：Layer 配置响应式（MaybeRefOrGetter + store computed）

- **状态**：Accepted（已实现）
- **日期**：2026-07-14
- **修订**：2026-12-09 — 补充禁 `open(() => …)` 的理由（声明点 vs 交互点；临时 ref/computed 的 owner）；补充「仅配置根 live、字段级 Ref 非 live」的辨析（语义 vs `toReactive` 附带行为）
- **修订**：2026-12-15 — 管线顺序补上 adapter 之后、bind 之前并入 `refs`
- **关联**：[ADR 0004](./0004-merge-unknown-fields.md)（未知字段白名单与 adapter 入参）；用户侧合并顺序见 [深入配置体系](../guide/extra/layer-config-system.md)

---

## 背景

当前 `createLayer` / `defineLayer` / `useLayer` / `clone` / `open` 的配置均在调用时经 `toFragment*` / `mergeFragment` **拍成 plain fragment** 写入 store。store 本身是 `reactive`，LayerView 会随 store 变更重 merge，但**入参侧不再订阅**用户传入的 ref / getter。

终端常见诉求：

| 场景 | API | 期望 |
|------|-----|------|
| content 内倒计时 title | `defineLayer(() => ({ props: { title } }))` | 同一次打开期间 title 随本地 state 更新，且不 remount content |
| 调用方绑选中行，空参 `open()` | `useLayer(Form, () => ({ props: { id } }))` | payload 长期在 `use` tier；`open()` 只负责 visible |
| 工厂级 i18n / 主题默认 | `createLayer(Dialog, () => ({ props: { title: t(…)) } }))` | 语言切换后默认 container props 更新 |
| 偏覆盖派生实例 | `clone(() => ({ props: { id: otherId } }))` | 未覆盖字段（如 `locale`）继续跟父 `use` 的 live 绑定 |

**明确不需要 live 的**：`open(config)` —— 当次打开快照；列表点开一行的 payload 不应悄悄跟着 hover/选中变。空参 `open()` 吃的是已绑定的 `use`（及更低 tier），不是给 `open` 做 getter。禁 `open(() => …)` 的完整理由见 §4。

---

## 决策

### 1. 哪些 API 接受 `MaybeRefOrGetter`

直接使用 Vue 的 `MaybeRefOrGetter<T>`（plain / `Ref` / getter / `ComputedRef`），不另起别名。

| API | 配置源 | 语义 |
|-----|--------|------|
| `createLayer(Container, config?)` | `MaybeRefOrGetter<LayerConfigCreate>`（含可选 `adapter`） | `create` tier live；见 §5 |
| `defineLayer(config?)` | `MaybeRefOrGetter<LayerConfigContainer>` | `define` tier live |
| `useLayer(Content?, config?)` | `MaybeRefOrGetter<LayerConfigContent>` | `use` tier live；`Content` 第一参保持静态 `Component` |
| `clone(config?)` | `MaybeRefOrGetter<LayerConfigContent>` | 见 §3 |
| `open(config?)` | **仅 plain** `LayerConfigContent` | 当次快照写入 `open` tier；**不**接受 getter/ref |

plain object = 常量源（computed 无依赖或依赖不变），行为与今日兼容。

**Live 粒度**：只认**配置根**的 `MaybeRefOrGetter`；配置树内的字段级 `Ref`（如 `props.title: someRef`）**不是** live 配置 API——原样透传为 prop 值，改 `.value` 不触发层 props 更新。完整辨析见 §1.1。

### 1.1 为何只做配置根 live，不做字段级 live

意图写法是在根 getter 内显式读出：

```ts
useLayer(Form, () => ({ props: { id: selectedId.value, title: t(key.value) } }))
```

而不是：

```ts
useLayer(Form, { props: { id: selectedId } }) // selectedId 为 Ref —— 不视为 live 绑定
```

#### 和「触发 `toReactive` 就行」的辨析

`store` 为 `reactive` 时，若对写入的 plain fragment **不** `markRaw`，Vue 深代理（`toReactive`）会自动 unwrap 嵌套 `Ref`，改 `.value` 即可推更新——**嵌套 `Ref` 变 live 几乎是白送的**。实现上「难」的是关掉它，不是打开它。

因此否决字段级 live **不是**因为做不到，而是契约选择：

1. **binding vs 透传只能选一边**  
   `{ props: { message: someRef } }` 两种读法互斥：库深度追踪（live 配置）vs 内容组件收到 `Ref` 本身（一等值）。本库选择后者；`store.open` 与 store keyed getter 对返回的 fragment `markRaw`，避免 `reactive(store)` 误开前者。

2. **深代理附带行为 ≠ 一等字段级 API**  
   仅靠 `toReactive` 只覆盖「对象里嵌了 `Ref`」；字段级 getter（`props: { id: () => x }`）、深层 `MaybeRef` 类型、跨层 merge 时「值还是绑定」仍要另定规则。根级 `toValue(source)` 一条管线已表达 live，不必把 Vue 深代理副作用提升成公开语义。

3. **主场景已被根 getter 覆盖**  
   倒计时 title、i18n、选中行等用 `() => ({ props: { … .value } })` 即可；字段级 live 增加歧义与脚枪面（以为在传值、实际在订阅），收益有限。

### 2. 实现策略：一路 computed，不 watch 写回

利用 `reactive` 内嵌 `ref`/`computed` 自动解包：

```text
MaybeRefOrGetter
  → computed(() => toFragment*(toValue(source)) …)  // create 桶可附带 adapter
  → create 直接放入 store；use / define 经 setup(key, computed) 成为该 key 的活跃记录
  → LayerView 读 store.* getter → merge → 取出 adapter → adapt → 并入 refs → bind → h()
```

- **不**用 `watch` + 赋值同步；依赖收集由 computed 承担。
- `refs` 在 adapter 之后、bind 之前并入 fragment。`props.ref` 串联时，框架内部 ref 先于各层用户 ref。
- 热更新只重 merge / 更 props；**不**因配置变化 bump content key（倒计时 title 不拆 content）。
- `component` 字段随整包 `toValue` 更新。已打开时组件身份变了靠 vnode 类型 remount content（当前不涨 `openId`）；其它字段仍对齐「已打开再 `open` 只更配置」。`contentId`（render 侧 content `key`）与 `openId`（打开计数）是两套概念；LayerView 目前把 `openId` 当作 `contentId` 传入。

#### Store 桶形态

| 桶 | 形态 | 原因 |
|----|------|------|
| `create` | `ComputedRef<LayerConfigFragmentCreate>` | 与其它 create 字段同一源；`adapter` 仅此桶携带 |
| `use` / `define` | getter，返回当前活跃 source 解包后的 fragment | `setup(key, source)` 换代；不赋值。没有活跃记录时是稳定的空对象 |
| `open` | plain，赋值替换 | 快照 API |
| `refs` | plain | 框架 internal |
| `use:template` / `define:template` | getter，指向这一代的 reactive slots fragment | `template()` 只写本代 slots；依赖 reactive 追踪写/删。旧 teardown 对不上活跃 id 则不动新记录 |

### 3. `clone`：父 `use` live fold + clone source

```ts
clone(config: MaybeRefOrGetter<LayerConfigContent> = {}) {
  use: computed(() =>
    mergeFragment(
      omitRefs(toValue(parentStore.use)),
      toFragmentFromContent(toValue(config)),
    ),
  )
}
```

| 部分 | 行为 |
|------|------|
| 父 `store.use` | **持续** `toValue`：未覆盖字段（如 `locale`）跟父 live |
| `clone(config)` | 可为 getter；覆盖字段（如 `id: otherId`）由子自己绑 |
| `props.ref` | 仍 `omitRefs` 父 use 段，避免多 instance 共享用户 ref |

**意图对齐**（偏覆盖）：

```ts
useLayer(Form, () => ({ props: { id: selectedId.value, locale: locale.value } }))
layer.clone(() => ({ props: { id: otherId.value } }))
```

- `id` → 子 getter（独立）
- `locale` → 继续跟父（省略 = 继承绑定，不是调用瞬间冻住）

空参 `clone()`：整份跟父 `use` live。若要完全独立且冻住父侧，调用方在 clone getter 里显式写死字段，或再调一次 `useLayer` 而非 clone。

### 4. `open` 保持快照

- `open()`：不写（或清空）`open` tier，只靠 `use` / `define` / `create` 等。
- `open({ props })`：写入 `open` tier 一次；打开期间父状态变不自动改 `open`；再 `open` 可更新。
- **不**提供 `open(() => …)`（即使实现上与 `MaybeRefOrGetter` 兼容、create/define/use 管线现成）；live 放在 `use` / `define` / `create`。

#### 为何刻意不对称（禁 `open(() => …)`）

`open(plain)` 与 `open(() => …)` 在类型/实现上本可统一，禁后者不是成本问题，而是 **调用点体裁与响应式所有权** 的引导：

1. **声明点 vs 交互点**  
   `create` / `define` / `use` / `clone` 的 getter 写在工厂或 `setup`：稳定作用域、长生命周期，作者在**声明绑定**。  
   `open` / `confirm` 写在 click、列表行回调、流程分支：短暂作用域、一次动作，作者在**投递当次 payload**。  
   live 只开放给前者，避免在交互点正规化「订阅」。

2. **临时 `ref` / `computed` 的 owner 错位**  
   Vue 里 `ref` / `computed` 默认跟创建时的 effect scope（通常是组件 `setup`）走。若允许 `open(() => …)`，交互点很容易写出「仅为此次打开现造、再交给 open tier 的 getter 续命」的响应式对象——寿命变成「被 store 上的 open 源抓着」，直到下次 `open` 替换或实例 dispose，**并不跟着组件（或明确的 scope）周期**。这与「响应式状态应有稳定 owner」的常识冲突；更糟时还会在 getter 体内现造 `computed`（每次重跑新建）。  
   create/define/use 的常见路径在 `setup`，闭包到的状态天然有主人；`open` 的常见路径几乎总在交互点，风险不对称。

3. **快照心智与层职责**  
   列表点开一行的 payload 不应悄悄跟着 hover/选中漂移；`open` 保持「读一次、写入覆盖槽」。长期跟页面状态的绑定写在 `use`（空参 `open()`），避免 open 成为第二个 live `use`、多层合并名存实亡。

空参 `open` + live `use` **覆盖「页面级长期绑定」主路径**，但不等价于「仅本次打开期间的 live 覆盖」。后者故意不提供一等 API：需要会话内可变状态时，放在 content / `defineLayer` 的组件态，或再次 `open(plain)` 整包替换，而不是在 click 里挂订阅。

### 5. `createLayer` 与 `adapter`：写入 `store.create`，adapt 前取出

与「工厂创建时抠出 `adapter` 另传 prop」不同：**`adapter` 跟其它 create 字段走同一条 `MaybeRefOrGetter → computed → store.create`**，在 merge 之后、bind 之前取出使用。

```ts
// createLayer
store.create = computed(() => {
  const { adapter, ...rest } = toValue(configSource)
  return {
    ...mergeFragment(
      toFragmentFromContainer(rest),
      { container: { component: Container } },
    ),
    adapter,
  }
})

// LayerView（示意）
const adapter = props.store.create.adapter // 读 create 桶；merge 不认此字段
const fragment = mergeFragment(
  props.store.create, // mergeFragment 只合并 content/container，忽略 adapter
  defineStore['define:template'],
  defineStore.define,
  props.store['use:template'],
  props.store.use,
  props.store.open,
)
const adapted = adapter ? adapter(fragment) : fragment
```

要点：

- `mergeFragment` **只认** `content` / `container`，`adapter` 挂在 create 对象上会被自然忽略，不必改 merge 语义。
- 不再经 `createLayerInstance` → `createLayerApp` 单独传 `adapter` prop（或仅作兼容过渡）；响应式与换函数引用都随 `store.create` 更新。
- 工厂顶层 `computed` 仍合法；可工厂级共享同一 `create` computed。
- adapter **函数体内**读 `isMobile` 等依赖仍然有效（render 期调用）；也可以在 getter 里返回不同 `adapter` 引用——两者都走统一订阅。

---

## 备选方案（否决）

| 方案 | 否决原因 |
|------|----------|
| `watch` + 写回 plain store | 要管 stop / 生命周期；与 Vue 依赖模型重复 |
| 字段级 live（嵌套 `Ref` / 深层 `MaybeRef`） | **非实现成本**：不 `markRaw` 即可靠 `toReactive` 让嵌套 `Ref` 误变 live。否决因与「Ref 原样透传」冲突，且深代理≠完整字段级 API；根 getter 已覆盖主场景。见 §1.1 |
| `open` 也支持 getter | 实现成本低且与 plain 兼容，但会在**交互点**正规化订阅：易诱导仅 open 期间存在、无组件 scope owner 的 `ref`/`computed`；并与「当次快照」及分层职责冲突。详见 §4。页面级 live 用 `use` + 空参 `open()` |
| clone 时父 use 快照 | 偏覆盖时 `locale` 等环境字段被误冻；与「省略 = 继承」不符 |
| `adapter` 从 config 抠出后单独闭包/prop 传递 | 与 create 其它字段两套通道；getter 换 adapter 易漏订阅 |

---

## 后果

- **兼容**：现有 plain 入参行为保持；仅扩展可传入 ref/getter/`computed`。
- **文档**：各 API live vs `open` 快照见 [深入配置体系](../guide/extra/layer-config-system.md)；clone 偏覆盖、继承父 live 以本文 §3 为准。
- **测试**：倒计时 title 不 remount；空参 `open` + `use` getter；`createLayer` getter；clone 覆盖 `id` 后 `locale` 仍跟父；LayerTemplate 仍只写 `*:template`；嵌套 `Ref` 在 open/use/create/define 均透传且改 `.value` 不推 props（防 `toReactive` 误 live）。

---

## 决策记录

| 项 | 结论 |
|----|------|
| `create` / `define` / `use` / `clone` 配置源 | Vue `MaybeRefOrGetter`（**仅配置根** live） |
| 字段级 / 嵌套 `Ref` | 非 live；原样透传；`markRaw` 防止 `toReactive` 误开（见 §1.1） |
| `open` | 仅 plain 快照（禁 getter：交互点不挂订阅 / 避免无稳定 owner 的临时响应式；见 §4） |
| 实现 | store 挂 computed，一路派生，无 watch 写回 |
| `adapter` | 写入 `store.create`，merge 后取出再 adapt；不单独传 prop |
| `refs` | adapter 之后、bind 之前并入；internal ref 先于用户 `props.ref` |
| `*:template` 桶 | 每代一份 plain slots，经 `setup()` 挂到 getter；不整体赋值 |
| clone 对父 `use` | live fold；clone source 可 live；strip 父 `props.ref` |
| 配置变化与 content remount | 不 bump content key；组件身份变化靠类型 remount；`openId` 仅 false→true |

---

## 参考

- [深入配置体系](../guide/extra/layer-config-system.md) — 用户侧合并顺序；本文把 define / use / create / clone 定为 live，`open` 保持快照
- Vue `MaybeRefOrGetter` / `toValue` / `reactive` 自动解包
