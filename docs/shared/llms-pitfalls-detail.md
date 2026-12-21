### Pitfalls (do NOT generate)

- **Maintaining a separate `visible` ref, or treating `dialog.visible` as a `Ref`**:
  - ❌ `const visible = ref(false)` alongside `open()`, or `dialog.visible.value` / `watch(dialog.visible, ...)`
  - Why: Dual source of truth desyncs on backdrop/ESC; instance fields are reactive getters, not `Ref`s.
  - ✅ Use `dialog.visible`, `watch(() => dialog.visible, ...)`, or `await dialog.$confirm()`.

- **Passing a function / getter / `ref` as the `open()` / `confirm()` config**:
  - ❌ `dialog.open(() => ({ props: { id: currentId.value } }))`
  - Why: Open-tier config is a plain-object snapshot only (not `MaybeRefOrGetter`); it is not reactive.
  - ✅ Put live defaults in `createLayer` / `defineLayer` / `useX`; pass a plain snapshot to `open()`.

- **Assuming re-`open()` merges with the previous open config**:
  - ❌ `$open({ id: 1 })` then `$open({ mode: 'create' })` expecting both props
  - Why: Each `open` / `$open` fully replaces the previous open-tier snapshot.
  - ✅ Pass the full snapshot for this open, or keep stable fields in `create` / `defineLayer` / `use`.

- **Putting `closeOn` at the top level of `defineLayer()`**:
  - ❌ `defineLayer({ closeOn: ['submit'] })`
  - Why: Top-level keys target the **container**; top-level `closeOn` is ignored.
  - ✅ Nest under content: `defineLayer({ content: { closeOn: ['submit'] } })`.

- **Calling `defineLayer()` asynchronously or inside nested child components**:
  - ❌ `onMounted(() => defineLayer(...))` or `defineLayer()` inside a sub-component nested under layer content.
  - Why: Call synchronously in content-root `setup()` so the first render sees define config; a nested child returns `{ exists: false }` (define config is a no-op).
  - ✅ Call synchronously at the top level of `setup()` in the content root (component passed to `useX()` / `open`, including `defineAsyncComponent` inners). Transparent HOCs must forward both attrs and slots; `defineLayer` detects via content prop/slot name `VUE_LAYERX_CONTENT` — do not reuse it.

- **Using `closeOn` object syntax without `when`**:
  - ❌ `closeOn: [{ event: 'ok', confirmed: true }]` (also a TypeScript error: `when` is required on object entries)
  - Why: Object entries require `when`; otherwise the rule is ignored (dev warning). Prefer string/`true` shorthands when always closing.
  - ✅ `closeOn: ['ok']` or `closeOn: [{ event: 'ok', when: 'always', confirmed: true }]`.

- **Passing full config objects to `$open()` / `$confirm()`**:
  - ❌ `dialog.$open({ props: { id: 1 }, container: { props: { width: '500px' } } })`
  - Why: `$open(props)` / `$confirm(props)` ≡ `open({ props })` / `confirm({ props })`; nested keys become content props.
  - ✅ Use `dialog.open({ props: { id: 1 }, container: ... })` when setting container or slots.

- **Calling `bindHost()` inside lifecycle hooks, event handlers, or short-lived row components**:
  - ❌ `onMounted(() => globalDialog.bindHost())` or `bindHost()` inside a table row cell.
  - Why: Must run synchronously in `setup()`; binding a short-lived Host unmounts the layer when that Host is destroyed.
  - ✅ Call in `App.vue` or a long-lived layout shell's `setup()`.

- **Using string component names on module-level singletons without `bindHost()`**:
  - ❌ `export const dialog = useDialog('UserForm')` without a Host.
  - Why: String resolution needs the bound Host's `appContext` / `$root` registry.
  - ✅ Import the component (`useDialog(UserForm)`) or `bindHost()` in the app shell.

See the relevant guide sections for detailed behavior and constraints.
