## 用法

### 基本用法

<!-- demo: basic -->

vue-layerx 将弹窗拆成两部分：**弹窗容器**（如 `ElDialog`）和 **弹窗内容**（如 `UserForm`）。下面三步依次绑定容器、绑定内容、打开弹窗，每一步都可以传入配置。

#### 1. 用弹窗组件创建专属组合式函数

```ts
// src/composables/dialog.ts
import { createLayer } from 'vue-layerx'
import { ElDialog } from 'element-plus'

export const useDialog = createLayer(ElDialog)
```

可以给 `ElDialog` 传入配置：

```ts
export const useDialog = createLayer(ElDialog, { 
  // props 原样传给 ElDialog
  props: { width: '480px', appendToBody: true } 
})
```

配置可以是响应式的：

```ts
const width = ref('480px')
export const useDialog = createLayer(ElDialog, () => ({ 
  props: { width: width.value, appendToBody: true } 
}))
```

#### 2. 使用弹窗组合式函数创建弹窗实例

```ts
// src/views/UserList.vue setup
import { useDialog } from '@/composables/dialog'
import UserForm from './UserForm.vue'

const dialog = useDialog(UserForm)
```

同样可以给 UserForm 传入配置：

```ts
const dialog = useDialog(UserForm, {
  // props 原样传给 UserForm（也可写 onXxx 监听其 emit）
  props: { mode: 'edit' }
})
```

响应式支持：

```ts
const mode = ref('edit')
const dialog = useDialog(UserForm, () => ({
  props: { mode: mode.value }
}))
```

也可传已注册组件名（自引用、全局注册等）：

```ts
const dialog = useDialog('UserForm')
```

> 解析规则见 [useLayer](#uselayer)。自引用避免循环依赖见 [嵌套同款详情]({{docsUrl}}/guide/cookbook/nested-self)。

也可传异步组件，首次打开时才加载内容：

```ts
import { defineAsyncComponent } from 'vue'

const UserForm = defineAsyncComponent(() => import('./UserForm.vue'))
const dialog = useDialog(UserForm)
```

> 弹窗会立即打开，内容里 `defineLayer` 声明的标题、footer 等在加载完成后才生效。想先加载再打开，见 [异步内容]({{docsUrl}}/guide/cookbook/dynamic-content#异步内容)。

#### 3. 随处调用实例方法

```ts
// src/views/UserList.vue setup 或 template

// 打开弹窗
dialog.$open()
// 打开弹窗并向 UserForm 传递参数
dialog.$open({ id: 1 })
// 等价于 open({ props })，即：$open(props) ≡ open({ props })
dialog.open({ props: { id: 1 } })

// 关闭弹窗
dialog.close()
```

> 可在实例预期生命周期内任意处调用这些方法。实例会绑定到 Host 组件，由 Host 持有其上下文与生命周期。跨组件或跨路由共享实例时，见 [上下文与生命周期]({{docsUrl}}/guide/basics/context-lifecycle)。

> 打开状态下再次 `$open` / `open` 会**整体替换**上一次的 open 配置：`$open({ id: 1 })` 后 `$open({ mode: 'create' })`，`id` 参数会被覆盖。

<!-- demo: basic-reopen -->

> `open({ ... })` 只接受普通对象（当次快照），不要传函数；要跟着数据变的默认值写在 `createLayer` / `defineLayer` / `useDialog` 等处。

> `createLayer` 的配置侧重弹窗容器，`useDialog` / `open` 的配置侧重弹窗内容，完整规则见 [配置逻辑与优先级](#配置逻辑与优先级)。

相关 API：[createLayer](#createlayer) · [useLayer](#uselayer) · [LayerInstance](#layerinstance)

### 关闭弹窗

<!-- demo: close-on -->

关闭弹窗有三种方式：

1. **手动关闭**：调用 `dialog.close()`。也可在 `props` 里监听内容事件，按需关闭（分支更灵活时用这种）：

```ts
const dialog = useDialog(UserForm, {
  props: {
    onCancel: () => dialog.close(),
    onOk: (valid) => {
      if (valid) dialog.close()
    },
  },
})
```

2. **卸载时自动关闭**：若 `useDialog` 在组件的 setup 内执行，组件卸载时创建的弹窗实例会自动关闭并卸载
3. **配置关闭**：通过 `closeOn` 在内容组件的某些事件发生时关闭弹窗

字符串写法表示事件触发即关闭：

```ts
const dialog = useDialog(UserForm, {
  closeOn: ['cancel'],
})
```

如果需要按条件关闭，可以改用对象写法，通过 `when` 指定关闭条件：

```ts
const dialog = useDialog(UserForm, {
  closeOn: ['cancel', {
    event: 'ok', // 触发关闭弹窗行为的事件
    when: (valid) => valid === true, // 接收 ok 事件的参数，返回 true 时才关闭弹窗
  }],
})
```

> `when` 必须是同步函数

`closeOn` 不会覆盖 `props` 里的同名监听，两者可同时使用——先触发你传入的回调，再按规则关闭：

```ts
useDialog(UserForm, {
  props: { onCancel },
  closeOn: ['cancel'],
})
```

监听函数（`onCancel`）报错不会影响弹窗关闭。内容组件内的 `closeOn` 见 [内容组件配置](#内容组件配置)。

相关 API：[CloseOnRaw](#closeonraw)

### Promise 式打开弹窗并等待结果

<!-- demo: confirm -->

支持 `await dialog.$confirm({ mode: "create" })`

此时，弹窗的“打开-关闭”会变成 `promise` 的 “`pending`-`settled`”

默认情况下，弹窗的所有关闭行为都会导致 `promise` 状态变为 `reject`，需要配置：

```ts
const dialog = useDialog(UserForm, {
  closeOn: ['cancel', { // cancel 事件关闭弹窗但 reject
    event: 'ok', // 触发关闭弹窗行为的事件
    when: 'always',  // 接收到 ok 事件时无条件关闭弹窗
    confirmed: true  // 关闭弹窗的同时 resolve 弹窗
  }],
})

// 手动调用时可以这样
dialog.close({ confirmed: true })
// 支持传递参数
dialog.close({ confirmed: true, args: ['任意参数'] })
```

配置后就可以：

```ts
const {
  data // 携带参数列表的首位：args[0]，类型为 unknown
  // ...其它参数见 API LayerConfirmResult
} = await dialog.$confirm({ mode: "create" })
if (data === '任意参数') {
  // ...
}
```

如果还需要处理除了 `confirmed` 外的其它关闭场景（取消、容器关闭按钮、组件卸载等）：

```ts
import { LayerConfirmError } from 'vue-layerx'

try {
  const { data } = await dialog.$confirm({ mode: "create" })
  // ...
} catch (e) {
  // 此处仅为 ts 类型收窄
  if (!(e instanceof LayerConfirmError)) throw e
  // e.code 'close' | 'busy'
  // e.result 关闭结果，仅 code 为 'close' 时有
  // e.result?.data 携带参数列表的首位：args[0]
}
```

> - 打开状态的弹窗，调用 `confirm` / `$confirm` 会直接 **reject**（`code: 'busy'`）；
> - 处于 `confirm` / `$confirm` 打开中的弹窗，调用 `open` / `$open` 会被忽略；
> - `confirmed` 只在关闭弹窗时生效，无法在弹窗保持打开时 resolve；例如 `when` 函数返回 `false` 时弹窗不关闭，`promise` 也继续 `pending`；

相关 API：[LayerConfirmResult](#layerconfirmresult) · [LayerConfirmError](#layerconfirmerror) · [LayerCloseOptions](#layercloseoptions)

### 内容组件配置

<!-- demo: define-layer -->

关闭行为、标题等逻辑上来自内容组件，可以在内容组件内配置：

```ts
// src/views/UserForm.vue setup
import { defineLayer } from 'vue-layerx'

defineEmits(['ok', 'cancel'])

// 通过 defineLayer 配置内容在弹窗内时的行为
defineLayer({
  content: {  // 注意这边要包在 content 内
    closeOn: ['cancel', {
      event: 'ok',
      when: 'always',
      confirmed: true,
    }],
  },
})
```

`defineLayer` 还支持给弹窗容器组件传递参数：

```ts
defineLayer({
  // 传给弹窗容器
  props: { title: '编辑用户' },
})
```

也可以响应式地处理 props

```ts
const props = defineProps<{ mode?: 'create' | 'edit' }>()

// 支持响应式参数
defineLayer(() => ({
  props: {
    title: props.mode === 'edit' ? '编辑用户' : '新建用户',
  },
}))
``` 

通过 `defineLayer` 可以将内容在弹窗内的使用方式集中配置。调用处只创建实例并打开：

```ts
// src/views/UserList.vue setup
import { useDialog } from '@/composables/dialog'
import UserForm from './UserForm.vue'

const dialog = useDialog(UserForm)

// 标题随 mode 变化，关闭事件已在 UserForm 里配好
dialog.$open({ mode: 'edit' })
dialog.$open({ mode: 'create' })
```

> - `defineLayer` 必须在 `setup` 内同步调用；
> - `defineLayer` 的配置只在 `UserForm` **作为** 弹窗内容根时有效（含 `defineAsyncComponent` 内层、以及转发 slots 的透明包装内层）；作普通组件嵌在页内或内容子树时不受影响；
> - `defineLayer` 用 slot name `VUE_LAYERX_CONTENT` 判断内容根，请不要占用同名

相关 API：[defineLayer](#definelayer)

### 插槽投递

不论是通过模板投递还是通过 JSX 投递，vue-layerx 都支持。按使用场景划分如下：

#### 调用方投给弹窗容器

<!-- demo: layer-template-container -->

模板投递需要使用 `LayerTemplate` 组件：

```vue
<!-- src/views/UserList.vue -->
<script setup lang="ts">
import { LayerTemplate } from 'vue-layerx'
import { useDialog } from '@/composables/dialog'
import UserForm from './UserForm.vue'

const dialog = useDialog(UserForm)
</script>

<template>
  <button @click="dialog.$open()">编辑</button>

  <!-- container 表示投递给弹窗容器 -->
  <LayerTemplate :to="dialog" container name="footer">
    <button @click="dialog.close()">关闭</button>
  </LayerTemplate>
</template>
```

也可以通过 `useDialog` 传入 JSX 配置：

```tsx
const dialog = useDialog(UserForm, {
  container: {
    slots: {
      footer: () => <button onClick={() => dialog.close()}>关闭</button>,
    },
  },
})
```

#### 调用方投给弹窗内容

<!-- demo: layer-template-content -->

不加 `container` 时，投递给弹窗内容组件：

```vue
<!-- src/views/UserList.vue -->
<LayerTemplate :to="dialog" name="extra">
  <span>仅这次附带的说明</span>
</LayerTemplate>
```

弹窗内容组件里需要声明插槽

```vue
<!-- src/views/UserForm.vue -->
<template>
  <ElForm />
  <slot name="extra" />
</template>
```

`useDialog` 内的写法：

```tsx
const dialog = useDialog(UserForm, {
  slots: {
    extra: () => <span>仅这次附带的说明</span>,
  },
})
```

#### 弹窗内容投给弹窗容器

<!-- demo: layer-template -->

弹窗内容里使用 `LayerTemplate` 时，`:to` 用 `defineLayer()` 的返回值：

```vue
<!-- src/views/UserForm.vue -->
<script setup lang="ts">
import { defineLayer, LayerTemplate } from 'vue-layerx'

const emit = defineEmits(['ok', 'cancel'])

const layer = defineLayer({
  props: { title: '编辑用户' },
})
</script>

<template>
  <ElForm />

  <LayerTemplate :to="layer" name="footer">
    <button @click="emit('ok')">确定</button>
    <button @click="emit('cancel')">取消</button>
  </LayerTemplate>
</template>
```

> 直接使用 `<UserForm />` 时，`LayerTemplate` 里的内容默认不渲染；加上 `visible-outside` 可在原位置渲染，见 [内容跨宿主复用]({{docsUrl}}/guide/cookbook/content-reuse)。
>
> 兼容性：Vue 2 不支持 Fragment，多个根节点（如上例两个按钮）会自动包一层 `display: contents` 的 `<layer-fragment>`，不影响布局。

也可以通过 `defineLayer` 传入 JSX 配置：

```tsx
const emit = defineEmits(['ok', 'cancel'])

defineLayer({
  props: { title: '编辑用户' },
  slots: {
    footer: () => (
      <>
        <button onClick={() => emit('ok')}>确定</button>
        <button onClick={() => emit('cancel')}>取消</button>
      </>
    ),
  },
})
```

> 与 Vue 一致，如果目标组件内没有声明插槽时，会正常投递但不会渲染内容。

相关 API：[LayerTemplate](#layertemplate) · [defineLayer](#definelayer)

### 配置逻辑与优先级

<!-- demo: config-merge -->

回顾 [基本用法](#基本用法)：vue-layerx 将弹窗拆成 **弹窗容器** 和 **弹窗内容**，并按使用步骤 **分层** 配置。

不同分层的配置有不同侧重，但大体结构是一致的，如表格：

<table>
<thead>
<tr>
<th>优先级</th>
<th>侧重容器</th>
<th>侧重内容</th>
</tr>
</thead>
<tbody>
<tr>
<td>
从上到下<br />从低到高
</td>
<td>

```js
{
  component, // 容器组件
  props,     // 容器 props
  slots,     // 容器插槽 JSX
  model,     // 容器 v-model 的 prop 名
  content: {
    component, // 内容组件
    props,     // 内容 props
    slots,     // 内容插槽 JSX
    closeOn,   // 触发关闭的内容事件
  },
}
```

</td>
<td>

```js
{
  component, // 内容组件
  props,     // 内容 props
  slots,     // 内容插槽 JSX
  closeOn,   // 触发关闭的内容事件
  container: {
    component, // 容器组件
    props,     // 容器 props
    slots,     // 容器插槽 JSX
    model,     // 容器 v-model 的 prop 名
  },
}
```

</td>
</tr>
<tr>
<td>容器组件全局</td>
<td><code>createLayer(component, { ... })</code>
</td>
<td></td>
</tr>
<tr>
<td>内容组件内</td>
<td><code>defineLayer({ ... })</code></td>
<td></td>
</tr>
<tr>
<td>具体弹窗实例</td>
<td></td>
<td><code>useDialog(component, { ... })</code></td>
</tr>
<tr>
<td>具体某次打开</td>
<td></td>
<td><code>open({ ... })</code><br /><code>confirm({ ... })</code></td>
</tr>
</tbody>
</table>

配置遵循就近原则：越接近具体弹窗实例或某次打开操作，优先级越高。

- 同一个配置，优先级高会覆盖优先级低的
- 不同位置的配置间会相互合并

<table>
<thead>
<tr>
<th>同位置：覆盖</th>
<th>不同位置：合并</th>
</tr>
</thead>
<tbody>
<tr>
<td>

```js
createLayer(ElDialog, {
  props: { title: '默认标题' },
})

const dialog = useDialog(UserForm, {
  container: { props: { title: '用户表单' } },
})

dialog.open({
  component: UserDetail,
  container: { props: { title: '编辑用户' } },
})
```

</td>
<td>

```js
createLayer(ElDialog, {
  props: { width: '500px' },
})

const dialog = useDialog(UserForm, {
  props: { mode: 'detail' },
  container: { props: { title: '用户表单' } },
})

dialog.open({
  props: { id: 1 },
})
```

</td>
</tr>
<tr>
<td>

```js
{
  container: {
    component: ElDialog,
    props: { title: '编辑用户' },
  },
  content: {
    component: UserDetail,
  },
}
```

</td>
<td>

```js
{
  container: {
    component: ElDialog,
    props: { width: '500px', title: '用户表单' },
  },
  content: {
    component: UserForm,
    props: { id: 1, mode: 'detail' },
  },
}
```

</td>
</tr>
</tbody>
</table>

> `createLayer` 还支持 `adapter` 用于转换最终配置，通常在 `AOP` 编程和全局强控配置时使用

相关 API：[LayerConfigCreate](#layerconfigcreate) · [LayerConfigUse](#layerconfiguse) · [LayerConfigContainer](#layerconfigcontainer)

### 渐进式迁移

<!-- demo: no-container -->

存量项目里常见 `UserDialog` 这类「一个文件里 `<el-dialog>` + 表单」的组件，调用方需要预埋组件并维护 `visible` 状态。

如果暂时无法拆分，只需在组件内声明 `LayerNoContainer`（外层不再包裹弹窗容器），就能像普通内容组件一样命令式打开：

```vue
<!-- src/views/UserDialog.vue -->
<script setup lang="ts">
import { defineLayer, LayerNoContainer } from 'vue-layerx'

defineProps<{ modelValue?: boolean }>()
const emit = defineEmits(['update:modelValue', 'success'])

defineLayer({
  component: LayerNoContainer, // 外层不再包裹弹窗容器
  content: { closeOn: ['success'] },
})
</script>

<template>
  <!-- 原 el-dialog + 表单，不变 -->
  <el-dialog
    :model-value="modelValue"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <el-form><!-- 原逻辑 --></el-form>
  </el-dialog>
</template>
```

调用方不再预埋组件、维护 `visible`，直接打开：

```ts
// src/views/UserList.vue setup
import { useDialog } from '@/composables/dialog'
import UserDialog from './UserDialog.vue'

const dialog = useDialog(UserDialog)

dialog.open({ props: { id: 1 } })
```

日后拆成纯表单时，去掉 `LayerNoContainer` 与外层 `el-dialog` 即可，调用方无需改动。

> - 显隐 props（按 `model`，默认 `modelValue`）会透传到内容组件上，内部弹窗的显隐字段需与 `model` 同名，否则用 `defineLayer({ component: LayerNoContainer, model: 'visible' })` 对齐；
> - 同类单体较多时，也可以创建专属组合式函数 `createLayer(LayerNoContainer)`，或在实例上指定 `useDialog(UserDialog, { container: { component: LayerNoContainer } })`

相关 API：[LayerNoContainer](#layernocontainer) · [defineLayer](#definelayer)

### 弹窗外的内容组件

在弹窗里，内容组件通过 `defineLayer` / `LayerTemplate` 配置弹窗容器的 props 和 slots。本质是**一个组件隔空控制另一个组件**（IoC）：容器只声明自己接收哪些 props / slots，填什么由内容决定。

不在弹窗里时，用 `createLayerLink` 建立 link：内容组件通过 `defineLayer` / `LayerTemplate` 声明的容器侧配置，可在同一 link 下的任意位置读取，或用 `LinkContainer` 按它渲染容器组件。

内容组件的写法和弹窗内完全一致：

```vue
<!-- UserDetail.vue -->
<script setup lang="ts">
import { defineLayer, LayerTemplate } from 'vue-layerx'

const props = defineProps<{ userId: string }>()
const layer = defineLayer(() => ({ props: { title: `${props.userId} · 用户详情` } }))
</script>

<template>
  <div><!-- 详情内容 --></div>
  <LayerTemplate :to="layer" name="actions"><button>重置密码</button></LayerTemplate>
</template>
```

容器也只是一个普通组件，如 `DetailLayout.vue`（声明 `title` prop 与 `<slot />` / `<slot name="actions" />` 插槽）。在宿主里用 `LinkContainer` / `LinkContent` 把两者连起来：

```vue
<script setup lang="ts">
import { createLayerLink } from 'vue-layerx'

const { LinkContainer, LinkContent } = createLayerLink()
</script>

<template>
  <!-- LinkContent 渲染 as 指定的内容组件，它通过 defineLayer / LayerTemplate 声明的容器侧配置可被同一 link 下的组件读取 -->
  <!-- LinkContainer 用这些配置渲染 as 指定的容器组件 DetailLayout -->
  <LinkContainer :as="DetailLayout">
    <LinkContent :as="UserDetail" user-id="1" />
  </LinkContainer>
</template>
```

`UserDetail` 声明的 `title` 和 `actions` 就落到了 `DetailLayout` 上；同一份 `UserDetail` 仍然可以直接用 `useDialog(UserDetail)` 打开——一份内容，多端复用。

如果只想读取某个插槽或 prop，保留 `LinkContent` 声明配置，再用 `LinkSlot` 和 `getLinkProp` 单独读取：

```vue
<script setup lang="ts">
import { createLayerLink } from 'vue-layerx'

const { LinkContent, LinkSlot, getLinkProp, getLink } = createLayerLink()
</script>

<template>
  <h1>{{ getLinkProp('title', '用户详情') }}</h1>
  <LinkContent :as="UserDetail" user-id="1" />
  <LinkSlot name="actions" />
  <!-- 整组透传：getLink().props / getLink().slots 不做回落，缺失时均为空对象 -->
  <DetailPanel v-bind="getLink().props" :has-actions="Boolean(getLink().slots.actions)" />
</template>
```

相关 API：[createLayerLink](#createlayerlink) · [defineLayer](#definelayer) · [LayerTemplate](#layertemplate)
