# SSR & Limitations

## SSR

`vue-layerx` can be safely installed and imported in Nuxt, Vite SSR, and similar projects. Layers themselves are **client-side UI**:

- When there is no DOM on the server, layers are not mounted.
- Call `open()` after `onMounted` or inside user interaction handlers (e.g. click events).
- Call `bindHost()` for module singletons inside client-side `setup`.
- Server-rendered HTML will **not** include layer content.

## Usage Limitations

- Module-level singletons must call `bindHost()` inside the `App` / `ConfigProvider` subtree (see [Context & Lifecycle](/en/guide/basics/context-lifecycle)).
- `open({ ... })` only accepts plain objects; for reactive defaults that track external state, configure them in `createLayer` / `defineLayer` / `useDialog` (see [Usage · Basic Usage](/en/guide/basics/usage#basic-usage)).
- `LayerTemplate`'s `name` must match the target slot name; otherwise it will not render (just like regular Vue slots).

## Related

- [Progressive Migration](/en/guide/basics/usage#progressive-migration)
