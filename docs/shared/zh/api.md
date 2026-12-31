## API

### createLayer

用弹窗容器组件创建专属组合式函数（即 `useLayer`，如 `useDialog`）。

```ts
function createLayer(Container, config?): LayerHook
```

#### createLayer 参数

| 参数名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `Container` | 弹窗容器组件，需支持通过 `v-model` 控制显隐；也可传已注册组件名，见下方说明 | `Component \| string` | — |
| `config` | 容器的默认配置，支持 ref / getter / computed，见 [LayerConfigCreate](#layerconfigcreate) | `MaybeRefOrGetter<LayerConfigCreate>` | `{}` |

#### createLayer 返回值

返回 `LayerHook`，即下文的 [useLayer](#uselayer)。可用 `LayerHook<PropsOf<typeof ElDialog>>` 显式标注导出类型。

### useLayer

`createLayer` 的返回值（如 `useDialog`），用内容组件创建弹窗实例。
- 在 `setup` 内调用时会自动继承调用处上下文，所在组件卸载时弹窗随之卸载；
- 在 `setup` 外（如模块级单例）调用时，后续可以在某个组件的 `setup` 内调用 `instance.bindHost()` 绑定组件上下文。

```ts
function useLayer(Content?, config?): LayerInstance
```

#### useLayer 参数

| 参数名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `Content` | 弹窗内容组件；可省略，之后在 `open({ component })` 中指定；也可传已注册组件名或 `defineAsyncComponent` | `Component \| string` | — |
| `config` | 实例的默认配置，支持 ref / getter / computed，见 [LayerConfigUse](#layerconfiguse) | `MaybeRefOrGetter<LayerConfigUse>` | `{}` |

> 也可传字符串组件名，解析方式与在调用处模板写 `<Xxx>` 一致（已绑定 **Host** 上的本地注册 + 全局；Pascal / camel / kebab）。尚未 `bindHost()` 时，`app.component(...)` 的全局组件不可用。未注册则当元素标签。本地注册不会进入容器 / 内容内部的组件解析，全局注册可以。`createLayer` 的 `Container` 与各配置里的 `component` 同理。

#### useLayer 返回值

返回弹窗实例，见 [LayerInstance](#layerinstance)。

### defineLayer

在内容组件 `setup` 中同步调用，配置该内容在弹窗中的行为。配置仅当该组件作为弹窗内容使用时生效（含 `defineAsyncComponent` 内层）。顶层字段指**容器**，内容侧配置（如 `closeOn`）写在 `content` 内。

```ts
function defineLayer(config?): LayerDefine
```

#### defineLayer 参数

| 参数名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `config` | 弹窗配置，支持 ref / getter / computed，见 [LayerConfigContainer](#layerconfigcontainer) | `MaybeRefOrGetter<LayerConfigContainer>` | `{}` |

#### defineLayer 返回值

返回 `LayerDefine`：

| 属性名 | 说明 | 类型 |
| --- | --- | --- |
| `exists` | 当前组件的弹窗容器是否存在 | `boolean` |

> 返回值用作 `LayerTemplate` 的 `:to`，不提供 `open` / `close`

### LayerInstance

`useLayer` / `clone` 返回的弹窗实例。

#### LayerInstance 属性

| 属性名 | 说明 | 类型 |
| --- | --- | --- |
| `visible` | 弹窗是否打开，只读 | `boolean` |
| `confirming` | 是否处于 `confirm` / `$confirm` 会话中，只读；为 `true` 时 `open` / `$open` 会被忽略，`confirm` / `$confirm` 会 reject `busy` | `boolean` |
| `content` | 打开时为内容组件实例，否则为 `null`，只读；异步组件加载期间为 `null`（显示 `loadingComponent` 时为其实例） | `ComponentPublicInstance \| null` |
| `container` | 打开时为容器组件实例，否则为 `null`，只读 | `ComponentPublicInstance \| null` |

> 以上属性均为响应式 getter（非 `Ref`），可直接用于模板、`computed`，或通过 getter 形式 `watch`：`watch(() => dialog.visible, (visible) => ...)`

#### LayerInstance 方法

| 方法名 | 说明 | 类型 |
| --- | --- | --- |
| `$open` | 打开弹窗并传递内容 props，`$open(props)` ≡ `open({ props })` | `(props?: LayerPropsInput) => void` |
| `open` | 打开弹窗（配置为普通对象快照，非响应式）；已打开时再次调用会整体替换上次 open 的配置；`confirm` 未结束时调用被忽略。`config` 字段同 `useLayer` 的 config，另可传 `component` | `(config?: LayerConfigContent) => void` |
| `$confirm` | Promise 式打开，`$confirm(props)` ≡ `confirm({ props })` | `(props?: LayerPropsInput) => Promise<LayerConfirmResult>` |
| `confirm` | Promise 式打开；以 `confirmed: true` 关闭时 resolve，否则 reject `LayerConfirmError`；已打开或确认中时 reject `busy`。见 [LayerConfirmResult](#layerconfirmresult)、[LayerConfirmError](#layerconfirmerror) | `(config?: LayerConfigContent) => Promise<LayerConfirmResult>` |
| `close` | 关闭弹窗；`confirmed` 决定 `confirm` 的结果，`args` 为携带的参数，见 [LayerCloseOptions](#layercloseoptions) | `(options?: LayerCloseOptions) => void` |
| `unmount` | 卸载弹窗 DOM；不清 Host 绑定；进行中的 `confirm` 会被 reject | `() => void` |
| `clone` | 基于当前实例创建新实例：共享 `createLayer` 的配置（含 create 层 `ref`），继承 `useLayer` 的配置但不含 use 层 `props.ref`，并合并 `config`；**不**继承源实例上 `<LayerTemplate :to>` 注册的插槽；`config` 支持响应式 | `(config?: MaybeRefOrGetter<LayerConfigContent>) => LayerInstance` |
| `bindHost` | 将实例绑定到当前 `setup` 所在组件，继承其 provide、`$router` 等上下文；用于模块级单例。`useLayer` / `clone` 在 `setup` 内调用时已自动绑定，重复绑定同一组件无副作用 | `() => void` |

### LayerTemplate

通过模板向弹窗容器或内容投递具名插槽。

#### LayerTemplate 属性

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `to` | 投递目标（必填）：调用方传弹窗实例，内容组件内传 `defineLayer()` 返回值 | `LayerInstance \| LayerDefine` | — |
| `name` | 目标插槽名（必填） | `string` | — |
| `container` | 仅 `to` 为弹窗实例时有效，投递给容器而非内容 | `boolean` | `false` |
| `visible-outside` | 弹窗外显示：内容组件作为普通组件使用（不在弹窗内）时仍渲染内容；在弹层内或 `to` 为弹窗实例时忽略 | `boolean` | `false` |

#### LayerTemplate 插槽

| 插槽名 | 说明 | 作用域参数 |
| --- | --- | --- |
| `default` | 投递的内容 | 目标插槽的作用域参数 |

#### LayerTemplate 投递目标

| 写法 | 目标 |
| --- | --- |
| 调用方 `:to="dialog"` | 内容组件的同名插槽 |
| 调用方 `:to="dialog" container` | 容器组件的同名插槽 |
| 内容组件内 `:to="layer"` | 容器组件的同名插槽 |

### LayerNoContainer

透明容器：作为容器组件使用时不渲染任何外壳，只渲染内容组件。用于自带弹窗 UI 的内容组件（如 `UserDialog`），示例见 [渐进式迁移](#渐进式迁移)。

| 指定位置 | 写法 | 适用 |
| --- | --- | --- |
| 容器组件全局 | `createLayer(LayerNoContainer)` | 同类组件较多，统一用专属组合式函数 |
| 内容组件内 | `defineLayer({ component: LayerNoContainer })` | 调用方无感知，按普通内容组件使用 |
| 具体弹窗实例 | `useDialog(C, { container: { component: LayerNoContainer } })` | 个例 |
| 具体某次打开 | `open({ container: { component: LayerNoContainer } })` | 单次 |

替换为 `LayerNoContainer` 后：

- 容器 props（含显隐 `model` 及 `createLayer` 的默认 props）合并到内容组件 props 上，同名时内容 props 优先。内部弹窗的显隐字段需与 `model` 同名，否则通过 `model` 配置对齐，如 `defineLayer({ component: LayerNoContainer, model: 'visible' })`；
- 没有外层容器可承载，容器插槽（`slots` 及投给容器的 `LayerTemplate`）不会渲染；调用方投给内容组件的插槽不受影响；
- 在 `defineLayer` 中指定时，由于 `defineLayer` 在 setup 时生效，打开时会先渲染外层已定的容器再切换为 `LayerNoContainer`（多数情况下无感知）

### createLayerLink

读取内容组件声明的容器侧配置：内容组件照常通过 `defineLayer` / `LayerTemplate` 声明容器侧配置（容器 props / slots），无需打开弹层，同一 link 下的组件即可读取这些配置，或用 `LinkContainer` 按这些配置渲染容器组件；link 只用到容器 props / slots，`component` / `model` 不参与（容器组件由 `LinkContainer` 的 `:as` 决定）。一条 link 对应一个内容根，按业务实例创建。同一时刻只有当前激活的 `LinkContent` 声明的配置生效：被 `KeepAlive` 缓存的内容失活时，link 清空当前配置（`LinkSlot` 回落默认插槽、`getLinkProp` 回落默认值、`getLink()` 返回空 `props` / `slots`），再激活时恢复该内容自己的 `defineLayer` / `LayerTemplate` 声明。

```ts
function createLayerLink(): LayerLink
```

#### createLayerLink 返回值

| 属性名 | 说明 | 类型 |
| --- | --- | --- |
| `LinkContent` | 内容壳：`:as` 为内容组件 / 已注册组件名，Vue 3 还可传 VNode（如 `RouterView` 插槽的 `Component`）；渲染内容组件，并使其声明的容器侧配置可被同一 link 下的组件读取 | `Component` |
| `LinkContainer` | 容器壳：`:as` 为容器组件 / 已注册组件名，Vue 3 还可传 VNode；用内容组件声明的容器 props / slots 渲染该容器组件，本地同名 attrs / slots 覆盖这些配置 | `Component` |
| `LinkSlot` | 按 `name` 渲染内容组件声明的容器具名插槽；无声明时回落到自身 `default` 插槽 | `Component` |
| `getLinkProp` | 按 `name` 读取内容组件声明的容器 prop；`getLinkProp(name, default)` 仅在 prop 为 `undefined` 时返回 `default`（`null` 原样返回） | `(name, default?) => value` |
| `getLink` | 读取内容组件声明的全部容器 `props` 与 `slots`，无声明时均为空对象，不做默认值回落（默认值请用 `getLinkProp` / `LinkSlot`）；需直接读取 `getLink().props` / `.slots` 以保持响应式，解构只能拿到当次快照 | `() => LinkData` |

> `LinkContent` 与使用这些配置的组件无需嵌套：`LinkSlot` / `getLinkProp` / `getLink` 可在同一 link 下的任意位置读取配置；`LinkContainer` 只是可选的渲染壳。

### 类型

#### LayerConfigCreate

`createLayer` 的配置。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `props` | 传给容器组件的 props，类型由 `Container` 推导；可含 `ref` | `LayerPropsInput` | — |
| `slots` | 投递给容器组件的插槽 | `Record<string, (props?) => VNode \| VNode[] \| null>` | — |
| `model` | 容器控制显隐的 `v-model` 属性名 | `string` | Vue 3：`'modelValue'`；Vue 2.7：`'value'` |
| `content` | 内容侧默认配置，可含 `component`（可为字符串组件名）/ `props` / `slots` / `closeOn` | `object` | — |
| `adapter` | 配置合并完成后、渲染前对配置做最后修改 | `LayerAdapter`，即 `(fragment: LayerConfigFragmentAdapted) => LayerConfigFragmentAdapted`（`container.component` 必存在） | — |

> `LayerConfigCreate` 顶层不含 `component`（由 `Container` 指定）

#### LayerConfigUse

`useLayer` 的配置。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `props` | 传给内容组件的 props，类型由 `Content` 推导；可含 `ref` | `LayerPropsInput` | — |
| `slots` | 投递给内容组件的插槽 | `Record<string, (props?) => VNode \| VNode[] \| null>` | — |
| `closeOn` | 内容组件触发哪些事件时关闭弹窗，见 [CloseOnRaw](#closeonraw) | `CloseOnRaw` | — |
| `container` | 容器侧配置，可含 `component`（可为字符串组件名）/ `props` / `slots` / `model`；`props` 类型由 `Container` 推导 | `object` | — |

> `LayerConfigUse` 顶层不含 `component`（由 `Content` 指定）

#### LayerConfigContainer

`defineLayer` 的配置。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `component` | 替换容器组件，如 `LayerNoContainer`；也可传已注册组件名 | `Component \| string` | — |
| `props` | 传给容器组件的 props | `object` | — |
| `slots` | 投递给容器组件的插槽 | `Record<string, (props?) => VNode \| VNode[] \| null>` | — |
| `model` | 容器控制显隐的 `v-model` 属性名 | `string` | — |
| `content` | 内容侧配置，可含 `props` / `slots` / `closeOn` | `object` | — |

#### CloseOnRaw

`closeOn` 由若干条规则组成，每条规则包含三个属性：

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `event` | 监听内容组件的哪个事件 | `string` | — |
| `when` | 什么情况下关闭：`'always'` 总是关闭；`'none'` 不关闭（用于移除低优先级配置中的同名规则）；函数接收事件参数，返回 `true` 时关闭 | `'always' \| 'none' \| (...args) => boolean` | — |
| `confirmed` | 关闭时是否视为确认：为 `true` 时 `confirm()` resolve，否则 reject；`when` 为 `'none'` 时始终为 `false` | `boolean` | `false` |

各种写法等价的完整规则如下：

| 写法 | 等价于 |
| --- | --- |
| `['ok']` | `{ event: 'ok', when: 'always', confirmed: false }` |
| `[{ event: 'ok', when, confirmed }]` | 原样使用；`when` 必填 |
| `{ ok: true }` / `{ ok: 'always' }` | `{ event: 'ok', when: 'always', confirmed: false }` |
| `{ ok: false }` / `{ ok: 'none' }` | `{ event: 'ok', when: 'none', confirmed: false }` |
| `{ ok: (...args) => boolean }` | `{ event: 'ok', when: fn, confirmed: false }` |
| `{ ok: { when, confirmed } }` | `{ event: 'ok', when, confirmed }`；`when` 必填 |

> 数组中的字符串都是事件名，`['none']` 表示监听名为 `none` 的事件

多处配置的 `closeOn` 按事件名合并：
- 不同事件名的规则合并保留；
- 同事件名的规则由高优先级整体替换
- 事件替换后 `when` 为 `'none'` 则移除该事件。

```ts
// 低优先级（如 `defineLayer` 中定义的）
{ ok: { when: 'always', confirmed: true }, cancel: true }
// 高优先级（如 `useLayer` 中定义的）
{ ok: (value) => !!value, cancel: false, close: true }
// 合并结果：ok 被整体替换（confirmed 回到 false）；cancel 被移除；close 增加
{ ok: { when: (value) => !!value, confirmed: false }, close: { when: 'always', confirmed: false } }
```

#### LayerCloseOptions

`close` 的参数。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `confirmed` | 为 `true` 时使进行中的 `confirm` resolve，否则 reject | `boolean` | — |
| `args` | 关闭时携带的参数，写入 `LayerConfirmResult.args` | `unknown[]` | `[]` |

#### LayerConfirmResult

`confirm` / `$confirm` resolve 的值，也是 `LayerConfirmError.result`。

| 属性名 | 说明 | 类型 |
| --- | --- | --- |
| `source` | 关闭来源 | `'content' \| 'container' \| 'instance' \| 'unmount'` |
| `event` | 触发关闭的事件名；手动 `close` / `unmount` 时无 | `string` |
| `args` | 关闭时携带的参数列表 | `unknown[]` |
| `data` | 即 `args[0]` | `unknown` |

#### LayerConfirmError

`confirm` / `$confirm` reject 的错误，可从 `vue-layerx` 导入用于 `instanceof` 判断。

| 属性名 | 说明 | 类型 |
| --- | --- | --- |
| `code` | `close`：未以 `confirmed: true` 关闭；`busy`：弹窗已打开或确认中 | `'close' \| 'busy'` |
| `message` | 错误消息 | `string` |
| `result` | 关闭结果，仅 `code` 为 `'close'` 时有 | `LayerConfirmResult` |

更多说明见 [文档]({{docsUrl}}/guide/reference/api)。
