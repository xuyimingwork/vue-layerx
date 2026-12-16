# SSR & Limitations

## SSR

`vue-layerx` can be safely installed and imported in Nuxt, Vite SSR, and similar projects. Layers themselves are **client-side UI**:

- `open()` has no call-timing restriction. With no DOM it only updates open state: the layer is not mounted, and the call does not throw.
- Open state and mount state are independent. An instance can be `visible` without having a mounted portal, including during SSR or after a mount failure.
- The client runs `setup` again, so the same `open()` mounts the layer once a DOM exists.
- Call `bindHost()` for module singletons synchronously inside client-side `setup`.
- Server-rendered HTML will **not** include layer content.

## Usage Limitations

- Module-level singletons must call `bindHost()` inside the `App` / `ConfigProvider` subtree (see [Context & Lifecycle](/en/guide/basics/context-lifecycle)).
- String component names (e.g. `useDialog('UserForm')`) resolve against the bound Host. Module-level singletons that use string names must `bindHost()` before `open`, or globals from `app.component(...)` will not resolve.
- `open({ ... })` only accepts plain objects; for reactive defaults that track external state, configure them in `createLayer` / `defineLayer` / `useDialog` (see [Usage · Basic Usage](/en/guide/basics/usage#basic-usage)).
- `LayerTemplate`'s `name` must match the target slot name; otherwise it will not render (just like regular Vue slots).

## Related

- [Progressive Migration](/en/guide/basics/usage#progressive-migration)
