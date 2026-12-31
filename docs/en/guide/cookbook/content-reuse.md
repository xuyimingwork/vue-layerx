<script setup>
import DemoBlock from '@docs/.vitepress/theme/components/DemoBlock.vue'
import Demo from '@docs/examples/content-reuse/App.vue'
import AppSource from '@docs/examples/content-reuse/App.vue?raw'
import PanelSource from '@docs/examples/content-reuse/NotePanel.vue?raw'
import NestedDemo from '@docs/examples/content-reuse/NestedApp.vue'
import NestedAppSource from '@docs/examples/content-reuse/NestedApp.vue?raw'
import ReviewSource from '@docs/examples/content-reuse/ReviewPanel.vue?raw'
import LinkDemo from '@docs/examples/content-reuse/LinkApp.vue'
import LinkAppSource from '@docs/examples/content-reuse/LinkApp.vue?raw'
import OrderSource from '@docs/examples/content-reuse/OrderPanel.vue?raw'
import LayersSource from '@docs/examples/content-reuse/layers.ts?raw'
import MessagesSource from '@docs/examples/content-reuse/messages.ts?raw'
</script>

# Content Reuse Across Hosts

The same content component is often reused across hosts: embedded inline in a page and opened inside a layer. The body can be reused as is; the tricky part is where the action buttons go. In a layer, they usually belong in the container's action area. Inline, they may stay right next to the body, or the page host may provide an action area of its own.

By default, `LayerTemplate` teleports content into the target slot and renders nothing in place. When buttons need to appear in both contexts, choose an approach based on **who provides the action area and whether the wrapper shell is the same**:

| Scenario | Approach |
|------|------|
| Same action bar, just rendered in both places | Built-in `visible-outside` |
| Different inline vs. layer shells (different nesting / layout) | Reuse the inner markup once and branch the outer wrapper by `layer.exists` (this page demonstrates VueUse's [`createReusableTemplate`](https://vueuse.org/core/createreusabletemplate/), though any template-reuse technique works) |
| The page and the layer each have their own action area | Declare the buttons once in the content and receive them inline with `createLayerLink` |

This page names the action slot `action` throughout. `ElDialog` uses a `footer` slot, so the examples map one to the other with an [adapter](/en/guide/basics/adapter) in `layers.ts`.

Closing the layer should still go through `emit` + `closeOn`—do not branch on `exists` to close.

## Scenario 1: Same Action Bar · `visible-outside`

Keep everything inside one `LayerTemplate`: inside a layer it teleports to the target slot; inline on a page it renders in place. Both share identical markup and styles without toggling classes via `exists`—leave spacing to the page layout or the container's action area.

```vue
<LayerTemplate :to="layer" name="action" visible-outside>
  <ElButton @click="emit('preview', text)">Preview</ElButton>
  <ElButton type="primary" @click="emit('save', text)">Save</ElButton>
</LayerTemplate>
```

<DemoBlock
  :demo="Demo"
  :files="[
    { name: 'App.vue', code: AppSource },
    { name: 'NotePanel.vue', code: PanelSource },
    { name: 'layers.ts', code: LayersSource },
    { name: 'messages.ts', code: MessagesSource },
  ]"
/>

The inline-reused approval panel in the next guide, [Form & Approval Workflow](./form-workflow), follows this exact pattern.

## Scenario 2: Different Inline vs. Layer Shells

If one side is a vertical sidebar with a title and the other is a horizontal bar at the bottom of the layer, the outer shells are no longer the same block. Rather than forcing `visible-outside` onto one tree, reuse the **inner action group** once and branch the outer wrapper with `layer.exists`.

Below is an example using VueUse's `createReusableTemplate` (**optional external dependency**, not built into vue-layerx):

```ts
const { define: DefineActions, reuse: ReuseActions } = createReusableTemplate()
```

```vue
<DefineActions>…Reject / More / Approve…</DefineActions>

<LayerTemplate v-if="layer.exists" :to="layer" name="action">
  <div class="layer-actions"><ReuseActions /></div>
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
    { name: 'layers.ts', code: LayersSource },
    { name: 'messages.ts', code: MessagesSource },
  ]"
/>

## Scenario 3: Each Host Has Its Own Action Area · `createLayerLink`

If the page and the layer each have a fixed action area, **let each host own it**. The content component delivers its buttons to `action` as usual, with no `visible-outside` and no `layer.exists` check.

Inline, receive them with `createLayerLink`: `LinkContent` renders the content and `LinkSlot` places the buttons in the page's own action area. Open the layer as usual and the buttons land in its `action` slot.

```ts
const { LinkContent, LinkSlot } = createLayerLink()
```

```vue
<header class="page-header">
  <h3>Order Details</h3>
  <div class="page-actions">
    <LinkSlot name="action" />
  </div>
</header>
<LinkContent :as="OrderPanel" @ship="onShip" />
```

<DemoBlock
  :demo="LinkDemo"
  :files="[
    { name: 'LinkApp.vue', code: LinkAppSource },
    { name: 'OrderPanel.vue', code: OrderSource },
    { name: 'layers.ts', code: LayersSource },
    { name: 'messages.ts', code: MessagesSource },
  ]"
/>

For more, see [Content components outside a layer](/en/guide/basics/usage#content-components-outside-a-layer).

## Next Steps

See [Form & Approval Workflow](./form-workflow) for a full business workflow. For `LayerTemplate` basics, see [Slot delivery](/en/guide/basics/usage#slot-delivery).
