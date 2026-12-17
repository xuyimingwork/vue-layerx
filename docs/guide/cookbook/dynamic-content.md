<script setup>
import DemoBlock from '@docs/.vitepress/theme/components/DemoBlock.vue'
import Demo from '@docs/examples/dynamic-content/App.vue'
import AppSource from '@docs/examples/dynamic-content/App.vue?raw'
import ProfileSource from '@docs/examples/dynamic-content/ProfileForm.vue?raw'
import NoteSource from '@docs/examples/dynamic-content/NoteForm.vue?raw'
import AsyncDemo from '@docs/examples/dynamic-content/AsyncApp.vue'
import AsyncAppSource from '@docs/examples/dynamic-content/AsyncApp.vue?raw'
import HeavySource from '@docs/examples/dynamic-content/HeavyForm.vue?raw'
import MessagesSource from '@docs/examples/dynamic-content/messages.ts?raw'
</script>

# 动态指定内容组件

弹层入口是固定的，但要弹哪个内容要到运行时才知道：路由分发到不同表单、AI 意图解析出不同的编辑页、或者「快捷新建」面板里用户从下拉里选类型。这类场景不必为每种内容各建一个实例，**创建时不绑内容，在 `open` 时再传入 `component`**。

## 场景：快捷新建

用户从「资料 / 备忘」里选一种，点打开。弹层实例只创建一次，内容在点击时才决定。

```ts
const layer = useDialog()

layer.open({ component: ProfileForm })
layer.open({ component: NoteForm })
```

<DemoBlock
  :demo="Demo"
  :files="[
    { name: 'App.vue', code: AppSource },
    { name: 'ProfileForm.vue', code: ProfileSource },
    { name: 'NoteForm.vue', code: NoteSource },
    { name: 'messages.ts', code: MessagesSource },
  ]"
/>

## 结构

| 部分 | 职责 |
|------|------|
| `App` | 维护可选项与当前选择；打开时把对应组件交给 `open` |
| 内容组件（`ProfileForm` / `NoteForm`） | 普通表单；业务完成时 `emit('done')`，关层协议用 `defineLayer` 的 `closeOn` 声明 |
| `useDialog()` | 创建时不绑内容，所有内容都从 `open` 传入 |

两种写法按「内容何时确定」选择：

| 场景 | 写法 |
|------|------|
| 页面里就知道弹哪个 | `useDialog(UserForm)`（创建时绑定） |
| 运行时才定，或同一实例要换不同内容 | `useDialog()` + `open({ component })` |

## 为什么这样写

- **实例数不随内容增长**：内容种类再多，也只是 `open` 时换一个 `component`，不必为每种内容维护一个实例。
- **关层协议跟着内容走**：每个内容自己用 `defineLayer` 声明 `closeOn`、标题等默认配置，换内容时这些配置随之生效，`App` 无需逐个判断。
- **内容仍是普通组件**：它只 `emit` 业务事件，不持有 `close()`，可以同样嵌进页面使用。

注意：未绑内容、且本次 `open` 也未传 `component` 时，层没有业务体（空壳）。改标题、宽度请走 `container:`，见 [打开与关闭](/guide/basics/usage#基本用法)。

## 异步内容

内容较重、需要按需加载时，先 `await` 动态 `import`（可自行加延迟 / 缓存），按钮上用 `loading` 反映等待；模块就绪后再 `open({ component })`：

```ts
const loading = ref(false)

async function openHeavy() {
  loading.value = true
  try {
    const { default: component } = await import('./HeavyForm.vue')
    layer.open({ component })
  } finally {
    loading.value = false
  }
}
```

<DemoBlock
  :demo="AsyncDemo"
  :files="[
    { name: 'AsyncApp.vue', code: AsyncAppSource },
    { name: 'HeavyForm.vue', code: HeavySource },
    { name: 'messages.ts', code: MessagesSource },
  ]"
/>

也可以直接把 Vue 的 `defineAsyncComponent` 传给 `open`（加载态画在弹层内，用它的 `loadingComponent` / `errorComponent`）。内容里写的 `defineLayer`（标题、`closeOn`、footer 等）在 async 内层同样生效。要在**触发按钮**上展示「组件加载中」，用上面这种先 await 再 open 更直观。

透明包装若包一层再渲染真正内容：须原样转发 **attrs 与 slots**（含 `VUE_LAYERX_CONTENT`），内层 `defineLayer` 才会生效；只转其一不够。`defineLayer` 用该名作为 content 的 prop name 与 slot name 判断内容根，请不要占用同名。

## 按次换壳

内容不变、只换容器时，在 `open` 里写 `container`。例如窄屏下当次改用 Drawer：

```ts
dialog.open({
  component: UserForm,
  props: { id: 1 },
  container: { component: ElDrawer },
})
```

`useDialog(Content, { container: { component } })` 同理。换壳后插槽名、`model` 等协议要自己对齐（或用 [adapter](/guide/basics/adapter) 统一改）；换成「无外层容器」见 [渐进式迁移](/guide/basics/usage#渐进式迁移)。Vue 2.7 上打开后再换容器的差异见 [Vue 2.7 兼容](/guide/start/vue2)。

## 下一步

同一内容既弹层又嵌页，见 [表单与审批](./form-workflow)。`confirm` 等结果见 [等待弹层结果](/guide/basics/usage#promise-式打开弹窗并等待结果)；`bindHost` / Host 见 [上下文与生命周期](/guide/basics/context-lifecycle)；`clone` 等见 [API：LayerInstance](/guide/reference/api#layerinstance)。
