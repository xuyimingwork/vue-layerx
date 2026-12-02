<script setup>
import DemoBlock from '@docs/.vitepress/theme/components/DemoBlock.vue'
import Demo from '@docs/examples/action-dual-host/App.vue'
import AppSource from '@docs/examples/action-dual-host/App.vue?raw'
import PanelSource from '@docs/examples/action-dual-host/NotePanel.vue?raw'
import NestedDemo from '@docs/examples/action-dual-host/NestedApp.vue'
import NestedAppSource from '@docs/examples/action-dual-host/NestedApp.vue?raw'
import ReviewSource from '@docs/examples/action-dual-host/ReviewPanel.vue?raw'
import MessagesSource from '@docs/examples/action-dual-host/messages.ts?raw'
</script>

# Dual-Host Action Area

The same content component is often both embedded inline in a page and opened inside a layer. In a layer, action buttons usually belong in the container's `footer` / `action` slot; inline on a page, they should stay right next to the body.

By default, `LayerTemplate` teleports content into the target slot and renders nothing in place. When buttons need to appear in both contexts, choose an approach based on **whether the wrapper shell is the same**:

| Scenario | Approach |
|------|------|
| Same action bar, just rendered in both places | Built-in `visible-outside` |
| Different inline vs. layer shells (different nesting / layout) | Reuse the inner markup once and branch the outer wrapper by `layer.exists` (this page demonstrates VueUse's [`createReusableTemplate`](https://vueuse.org/core/createreusabletemplate/), though any template-reuse technique works) |

Closing the layer should still go through `emit` + `closeOn`—do not branch on `exists` to close.

## Scenario 1: Same Action Bar · `visible-outside`

Keep everything inside one `LayerTemplate`: inside a layer it teleports to the target slot; inline on a page it renders in place. Both share identical markup and styles without toggling classes via `exists`—leave spacing to the page layout or container footer.

```vue
<LayerTemplate :to="layer" name="footer" visible-outside>
  <ElButton @click="emit('preview', text)">Preview</ElButton>
  <ElButton type="primary" @click="emit('save', text)">Save</ElButton>
</LayerTemplate>
```

<DemoBlock
  :demo="Demo"
  :files="[
    { name: 'App.vue', code: AppSource },
    { name: 'NotePanel.vue', code: PanelSource },
    { name: 'messages.ts', code: MessagesSource },
  ]"
/>

The inline-reused approval panel in the next guide, [Form & Approval Workflow](./form-workflow), follows this exact pattern.

## Scenario 2: Different Inline vs. Layer Shells

If one side is a vertical sidebar with a title and the other is a horizontal footer bar, the outer shells are no longer the same block. Rather than forcing `visible-outside` onto one tree, reuse the **inner action group** once and branch the outer wrapper with `layer.exists`.

Below is an example using VueUse's `createReusableTemplate` (**optional external dependency**, not built into vue-layerx):

```ts
const { define: DefineActions, reuse: ReuseActions } = createReusableTemplate()
```

```vue
<DefineActions>…Reject / More / Approve…</DefineActions>

<LayerTemplate v-if="layer.exists" :to="layer" name="footer">
  <div class="footer-actions"><ReuseActions /></div>
</LayerTemplate>
<aside v-else class="side-panel">
  <p class="side-panel__title">Review Actions</p>
  <div class="side-panel__stack"><ReuseActions /></div>
</aside>
```

<DemoBlock
  :demo="NestedDemo"
  :files="[
    { name: 'NestedApp.vue', code: NestedAppSource },
    { name: 'ReviewPanel.vue', code: ReviewSource },
    { name: 'messages.ts', code: MessagesSource },
  ]"
/>

## Next Steps

See [Form & Approval Workflow](./form-workflow) for a full business workflow. For `LayerTemplate` basics, see [Deliver Slots to the Layer](/en/guide/basics/usage#deliver-slots-to-the-layer).
