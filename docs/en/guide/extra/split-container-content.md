# Container & Content Design Philosophy

> This article assumes you have read [Usage](/en/guide/basics/usage) and are familiar with the basic APIs. Rather than explaining how to use them, it explains *why* they are designed this way. For the configuration system itself, see [Deep Dive: Layer Config System](/en/guide/extra/layer-config-system).

## Decoupling Content from Presentation: Business Components Shouldn't Own Containers

Business content (forms, detail views, filter panels) is an independent business module and should not be coupled to "being displayed in a dialog" for two reasons:

- **Limited reuse**: once a Dialog / Drawer is hardcoded inside a business component, it becomes hard to embed inline in a page or open inside a different container.
- **Polluted business code**: presentation concerns like `visible`, backdrop, close animations, and header layout leak into business logic, even though business and presentation evolve at different paces.

Content and presentation vary along two independent axes:

- **Same content, different containers**: the same business content needs different shells across layouts or devices—e.g. a Dialog on desktop, a Drawer or Popup on narrow screens.
- **Same container, different content**: the container is fixed, while the content is decided at runtime—e.g. route-driven dispatch or AI-intent-driven forms (see [Dynamic Content](/en/guide/cookbook/dynamic-content)).

Therefore, content should be a plain Vue component decoupled from presentation. For the same reason, vue-layerx does not provide an API to "directly open a `UserDialog`"—the container does not belong to the content, and opening must be the composition of `container × content` (e.g. `useDialog(UserForm)`).

## Why No Built-In Container: Layers Are Shared, Not Isolated

A common approach in imperative dialog libraries is to ship a built-in dialog component (such as a Headless Dialog) so you can open content without an external container. The issue isn't that a built-in dialog isn't good enough—it's that **layers are not isolated**.

- **Layers share one spatial and interaction stack**: MessageBox, Dialog, Drawer, Message, and Toast share the same z-index space. Beyond stacking order, they must coordinate: which layer is on top, ensuring ESC only closes the topmost layer, handing off focus traps between layers, and coordinating scroll locking across multiple open layers. These are system-wide states, not properties of a single container.
- **A built-in dialog introduces a second state source**: it becomes an independent z-axis stack with its own layering and interaction state, unable to sort cleanly with your UI library's MessageBox or Drawer. ESC may close the wrong layer, focus may be stolen, or scroll lock may release prematurely. It looks like removing a dependency, but really just moves the problem elsewhere.

That is why vue-layerx ships no built-in Modal. Instead, `createLayer` adapts your project's existing layer containers (e.g. `createLayer(ElDialog)`), focusing strictly on orchestrating `container × content`.

## How the Library Interacts with Container and Content: It's All About `visible`

Once both container and content are provided externally, there is really only one thing the library needs to coordinate: **toggling `visible`**. Yet the two sides are asymmetric:

- **Container**: involves both "open" and "close". The library opens it, and the user can also bypass the library by clicking X or the backdrop to close it. This two-way control naturally reduces to **`v-model`** (default `modelValue`)—written by the library on open, written back by the container on close.
- **Content**: never needs "open" (opening is a presentation state change on the container, not a business event), only "close". And closing from the content side is much subtler than from the container side.

## How Content Triggers Closing: `closeOn` / `when` Instead of `close()`

The most intuitive idea is to give content a `close()` method so it can close the layer when done. However, that breaks content reusability:

For a content component to work equally well inside a layer and embedded in a page, **layers and regular pages must talk to content on equal terms**—exclusively through standard `props` and `emits`, without granting content extra powers to manipulate a layer. Once content can call `close()`, "content controls the layer" becomes the default pattern, and the component loses its independence outside a layer.

Therefore, content only uses `emit` to announce "what happened", while the library decides externally whether to close:

- **`closeOn`**: declares which content events trigger closing. The library wires them as `onXxx` listeners during binding.
- **`when`**: after an event fires, inspects the payload to decide whether *this* occurrence should close—only returning strictly `true` closes the layer.

`when` is synchronous because its semantic boundary is clear: it is a filter answering "does this event count as completion?", not "is the user allowed to leave?". Asynchronous leave confirmations (such as a MessageBox) belong to the container's close behavior, not `when`.

This mechanism also guarantees inline reuse: inline pages listen with `@success`, layers wire `closeOn`, and the business completion path is identical.

## The Seam: Why Can Content Configure the Container via `defineLayer`?

You might wonder: if content and container should be decoupled, why allow content files to configure container-related options like title, width, `beforeClose`, and `closeOn` via `defineLayer`? Doesn't that reintroduce tight coupling?

**Why it belongs on the content side**: a content component knows best what its "default attire" should be when opened in a layer—what title it should have, how wide it needs to be so it doesn't feel cramped, which event signals completion, and whether unsaved changes should block closing. Without colocating these defaults with the content, every call site would have to repeat them, leading to boilerplate and drift.

**Why it does not create tight coupling**:

- **Default declarations, not control**: `defineLayer` sits alongside `defineProps` / `defineEmits` as an **external declaration** attached to the component. The returned `LayerDefine` exposes no methods to control the layer, so content still holds no control over it.
- **Completely inert outside a layer**: when the component is embedded directly in a page, `defineLayer` config is never consumed and does not affect standalone execution.
- **Defaults only, never locked in**: callers can override any of these options per container or scenario when opening.

## Summary

- **Content**: a regular component that only communicates "what happened" via `props` / `emits`.
- **Container**: provided externally (`createLayer`); the library syncs its `visible` via `v-model`.
- **Library**: translates content events into close decisions via `closeOn` / `when`, and carries content's external defaults via `defineLayer`.

Related: [Deep Dive: Layer Config System](/en/guide/extra/layer-config-system), [Dynamic Content](/en/guide/cookbook/dynamic-content), [Form & Approval Workflow](/en/guide/cookbook/form-workflow)
