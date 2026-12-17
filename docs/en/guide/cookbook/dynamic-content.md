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

# Dynamic Content Component

Sometimes the layer trigger is fixed, but which content to show is only known at runtime: routing to different forms, AI intent resolution opening different editors, or a "Quick Create" menu where the user picks a type from a dropdown. In these cases, you don't need a separate instance for every content type—**create the instance without binding content, and pass `component` at `open` time**.

## Scenario: Quick Create

The user picks between "Profile" and "Note" and clicks Open. The layer instance is created once; the content is chosen on click.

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

## Structure

| Part | Responsibility |
|------|------|
| `App` | Maintains available options and current selection; passes the chosen component to `open` |
| Content components (`ProfileForm` / `NoteForm`) | Regular forms; `emit('done')` on completion, declaring the close protocol via `defineLayer`'s `closeOn` |
| `useDialog()` | Created without bound content; all content is passed via `open` |

Choose between the two styles based on when the content is known:

| Scenario | Style |
|------|------|
| Known when writing the page | `useDialog(UserForm)` (bound at creation) |
| Determined at runtime, or one instance swaps between components | `useDialog()` + `open({ component })` |

## Why This Pattern

- **Instance count doesn't grow with content types**: no matter how many content components exist, you just pass a different `component` to `open`.
- **Close protocol travels with content**: each content component declares its own `closeOn`, title, and defaults via `defineLayer`; swapping content automatically applies its config without `App` branching on each type.
- **Content stays a regular component**: it only emits business events without holding `close()`, so it can still be embedded inline.

Note: if no content is bound and `open` does not pass `component`, the layer renders an empty shell. To change title or width, use `container:`—see [Basic Usage](/en/guide/basics/usage#basic-usage).

## Async Content

For heavy content loaded on demand, `await` a dynamic `import` first (optionally with delay or caching), show a `loading` state on the trigger button, and call `open({ component })` once the module is ready:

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

You can also pass Vue's `defineAsyncComponent` directly to `open` (rendering its `loadingComponent` / `errorComponent` inside the layer). `defineLayer` inside the async inner component (title, `closeOn`, footer, etc.) still applies. If you want to show "loading" on the **trigger button**, awaiting before `open` is more direct.

Transparent wrappers that render the real content must forward **both attrs and slots** (including `VUE_LAYERX_CONTENT`) for inner `defineLayer` to take effect; forwarding only one channel is not enough. `defineLayer` uses that name as the content prop name and slot name to detect the content root — do not reuse it.

## Per-Call Container Swap

To keep the same content while swapping the container, pass `container` in `open`. For example, switching to a Drawer on narrow screens:

```ts
dialog.open({
  component: UserForm,
  props: { id: 1 },
  container: { component: ElDrawer },
})
```

`useDialog(Content, { container: { component } })` works the same way. After swapping containers, align slot names, `model`, etc. manually (or normalize them via [Adapter](/en/guide/basics/adapter)); to switch to "no outer container", see [Progressive Migration](/en/guide/basics/usage#progressive-migration). For Vue 2.7 behavior when swapping containers while open, see [Vue 2.7 Compatibility](/en/guide/start/vue2).

## Next Steps

For reusing the same content in both layers and inline pages, see [Form & Approval Workflow](./form-workflow). For awaiting layer results like `confirm`, see [Promise-Based Dialog Opening](/en/guide/basics/usage#promise-based-dialog-opening); for `bindHost` / Host, see [Context & Lifecycle](/en/guide/basics/context-lifecycle); for `clone` and more, see [API: LayerInstance](/en/guide/reference/api#layerinstance).
