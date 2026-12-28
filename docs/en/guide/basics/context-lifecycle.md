<script setup>
import DemoBlock from '../../../.vitepress/theme/components/DemoBlock.vue'
import Demo from '../../../examples/context-lifecycle/App.vue'
import AppSource from '../../../examples/context-lifecycle/App.vue?raw'
import HostPanelSource from '../../../examples/context-lifecycle/HostPanel.vue?raw'
import ContentSource from '../../../examples/context-lifecycle/ScopeContent.vue?raw'
import ModuleSource from '../../../examples/context-lifecycle/module-dialog.ts?raw'
import MessagesSource from '../../../examples/context-lifecycle/messages.ts?raw'
</script>

# Context & Lifecycle

## What Is Context

When opened imperatively, content is **mounted dynamically at runtime** and does not live inside the template component tree where you wrote the call. Ancestor `provide`, `ElConfigProvider` (theme, locale, size), etc. do not reach the content by default—`inject` / `useGlobalConfig` will not match. This is an extra consideration compared to writing `<ElDialog>` directly in a template.

## What Is Lifecycle

Here, "lifecycle" refers to **when a layer is completely unmounted from the DOM and memory**.

`close()` typically only hides the layer; its DOM nodes and component instances may still remain. If opened layers are never fully unmounted, they keep occupying DOM and memory and gradually leak.

Therefore, a clear point for full unmounting is needed (such as `unmount()`, or automatic cleanup when the Host unmounts as described below).

## Why Host Exists

Context (whether content can `inject`) and lifecycle (when the layer is fully unmounted) are conceptually **two independent concerns**.

vue-layerx considers them together:

- Most of the time, when the component using a layer unmounts, the layer should not stay behind—for example, a layer opened on route A should disappear and unmount when navigating to route B rather than floating over the new page (if the page is cached by `keep-alive`, see [With keep-alive / Route Caching](#with-keep-alive--route-caching)).
- At the same time, the layer usually needs to inherit the context (`provide`, ConfigProvider, etc.) of the component using it.

This matches the traditional behavior of putting `<ElDialog>` in a page template: the dialog follows the page's lifecycle and receives the page's injections.

Hence the concept of **Host** (`LayerHost`): the component that owns the layer's **context and lifecycle**. When an instance is created, it automatically binds to the current component in `setup` (this applies to both `useDialog` and `clone`).

- **Context**: content inherits the Host's `provide` / `appContext`.
- **Lifecycle**: when the Host unmounts, the instance's layer is fully unmounted.

Most of the time, the Host is the same component that opens the layer—calling `useDialog` and `open` inside a page means both context and unmounting follow that page:

```ts
// Inside a page / layout component's setup
const dialog = useDialog(UserForm)
dialog.open() // Shares this page's context; unmounts when this page (or route) unmounts
```

Sometimes they differ, for example:

- A table row is short-lived, yet you want the layer to follow the list page or layout.
- A global MessageBox should align with `App` or an `ElConfigProvider` shell rather than a deeply nested button component.

In those cases, do not let the short-lived component be the Host. Below are common patterns.

## When Host Differs from the Caller

There is only one rule: **the Host must be the component that owns the desired context and lifecycle**; the component with the trigger button can simply call `open`. There are two common ways to wire this up depending on where the instance lives—neither is inherently better.

### Scenario: Opened from Multiple Places, Host Follows Layout / List Page

Call `useDialog` in the owning component (which auto-calls `bindHost`), then `provide` or export it; deep buttons only call `open`:

```ts
// Layout.vue (wrapped inside ElConfigProvider)
const dialog = useDialog(UserForm)
provide('userDialog', dialog)

// Deeply nested button
const dialog = inject('userDialog')!
dialog.open({ props: { id } })
```

Best for: short-lived list rows or deep buttons where you don't want the layer to unmount with the row, or want it to follow page-level `provide`.

### Scenario: Module-Level Singleton

Create the instance at module scope and `import` the same instance everywhere; call `bindHost()` **synchronously inside `setup`** of the owning shell (`App` or a layout with ConfigProvider):

```ts
// layers/message-box.ts
export const messageBox = useDialog(MessageContent)
```

```ts
// App.vue or layout
messageBox.bindHost()
```

Note: `bindHost()` must be called **synchronously inside `setup`**. Re-binding the same Host is a silent no-op; rebinding to another component while the current Host is still alive, or calling outside `setup`, is ignored with a warning. `ElConfigProvider` must be an ancestor of the component calling `bindHost`.

Best for: global MessageBox or a shared instance reused across routes.

## Demo

Change the size or business `provide` and open the layer: inside the layer you should see the injected label, `useGlobalConfig('size')`, and the measured width×height of a button inheriting that size. Note that `ElConfigProvider` wraps the Host (`App.vue`), while `useDialog` / `bindHost` live inside (`HostPanel.vue`).

<DemoBlock
  :demo="Demo"
  :files="[
    { name: 'App.vue', code: AppSource },
    { name: 'HostPanel.vue', code: HostPanelSource },
    { name: 'ScopeContent.vue', code: ContentSource },
    { name: 'module-dialog.ts', code: ModuleSource },
    { name: 'messages.ts', code: MessagesSource },
  ]"
/>

## Closing, Unmounting DOM, and Unmounting Host

| Action | Effect |
|------|------|
| `close()` | Hides the layer; portal DOM usually remains |
| `unmount()` | Unmounts this instance's portal DOM; does **not** clear Host binding |
| Host `onUnmounted` | Clears Host binding and unmounts the layer |

For everyday business logic, `close()` is sufficient. If a module singleton is bound to a short-lived page, the binding drops when that page unmounts; to reuse it across routes, bind the Host to a long-lived `App` / layout shell, or call `bindHost()` again in the new shell's `setup`.

### With keep-alive / Route Caching

The library only clears the binding and unmounts the layer when the Host **truly unmounts** (`onUnmounted`); it does **not** automatically `close()` or take other actions on `keep-alive` deactivation.

This matches an `<ElDialog>` with `append-to-body` in a template: when a page is cached and hidden, an open layer may still float on `body`. If needed, place the Host on a layout shell outside `keep-alive`, or call `close()` manually in the page's `onDeactivated`.

`createLayerLink` has its own rule: only the container-side config declared by the currently active `LinkContent` is in effect at a time. When a content cached by `keep-alive` deactivates, the link clears its current config (`LinkSlot` falls back to its default slot, `getLinkProp` to its default value, `getLink()` returns empty `props` / `slots`); activating it again restores that content's own `defineLayer` / `LayerTemplate` declarations.

## Next Steps

See [API: LayerInstance](/en/guide/reference/api#layerinstance) for `clone`, `content` / `container` refs, and the full member table.
