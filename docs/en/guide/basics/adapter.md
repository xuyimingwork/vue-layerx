<script setup>
import DemoBlock from '../../../.vitepress/theme/components/DemoBlock.vue'
import Demo from '../../../examples/legacy/App.vue'
import AppSource from '../../../examples/legacy/App.vue?raw'
import DialogSource from '../../../examples/legacy/UserDialog.vue?raw'
import FormSource from '../../../examples/legacy/UserForm.vue?raw'
import MessagesSource from '../../../examples/legacy/messages.ts?raw'
</script>

# Adapter

Use `adapter` to transform the final config after all config layers have been merged. Most page authors can skip this chapter—it is mainly needed when maintaining shared files like `composables/dialog.ts`.

As covered earlier, configs from `createLayer`, `defineLayer`, `open`, etc. are stacked together, where [later sources take higher priority](/en/guide/basics/usage#configuration-priority).

So if you only set `props: { closeOnClickModal: false }` in `createLayer`, that is just a default—a later `open` passing `true` will still override it to `true`.

Sometimes a project needs not a default, but an **enforced final result** regardless of what callers pass. In that case, add an `adapter` to `createLayer`: after all configs are merged, the result is handed to your adapter for final adjustments before rendering. Business pages continue calling `open()` as usual.

```ts
import type { LayerAdapter } from 'vue-layerx'
import { createLayer } from 'vue-layerx'
import { ElDialog } from 'element-plus'

const enforceMaskNotClosable: LayerAdapter = (config) => ({
  ...config,
  container: {
    ...config.container,
    props: {
      ...config.container?.props,
      closeOnClickModal: false, // Placed last: locked in after merge
    },
  },
})

export const useDialog = createLayer(ElDialog, {
  adapter: enforceMaskNotClosable,
})
```

You can also rename or remove fields based on the merged result (for example, mapping `width` to another container's `size`, or switching `container.component` to a Drawer based on viewport width).

If you only need to swap the shell for a single call or instance without a factory-wide rule, pass `container: { component }` directly in `open` or `use`—see [Dynamic Content · Per-Call Container Swap](/en/guide/cookbook/dynamic-content#per-call-container-swap).

## Choosing Between `open`, Defaults, and `adapter`

- Affect only this call → `open({ … })` or `useDialog(Content, { … })` (including swapping `container.component`)
- Default when nobody specifies it → `props` in the second argument of `createLayer`
- Enforce a project convention after merging → `adapter`

## Handling Monolithic and Split Content in One Factory

When legacy dialogs are still monolithic (`<el-dialog>` + form in a single file) and you want them to share the same `createLayer(ElDialog)` with already-split content: detect monolithic components in `adapter` and swap the container to `LayerNoContainer` so they are not wrapped in a second Dialog. Callers still use `useLayer(…)` / `open({ props })` with minimal changes before and after migration.

For a simpler approach where content self-declares "no outer container", see [Progressive Migration](/en/guide/basics/usage#progressive-migration) (`defineLayer({ component: LayerNoContainer })`). The demo below shows **factory-side mixing via `adapter`**:

```ts
const useLayer = createLayer(ElDialog, {
  adapter: (f) =>
    isMonolith(f.content?.component)
      ? { ...f, container: { ...f.container, component: LayerNoContainer } }
      : f,
})
useLayer(UserDialog) // LayerNoContainer + props pass-through, no extra Dialog wrapper
useLayer(UserForm)   // Regular ElDialog + content
```

<DemoBlock
  :demo="Demo"
  :files="[
    { name: 'App.vue', code: AppSource },
    { name: 'UserDialog.vue (monolith)', code: DialogSource },
    { name: 'UserForm.vue (split)', code: FormSource },
    { name: 'messages.ts', code: MessagesSource },
  ]"
/>

## Next Steps

If your container and form are still coupled and you prefer content-side declaration, see [Progressive Migration](/en/guide/basics/usage#progressive-migration); otherwise, check [SSR & Limitations](/en/guide/reference/ssr).
