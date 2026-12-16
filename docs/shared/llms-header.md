# vue-layerx

> Imperative Vue layers (dialogs, drawers, popups): open with a call-site API similar to navigation—pass per-open props, then close or await a result. Write content as regular components. Vue 2.7 / 3.3+ (incl. Vapor). No additional runtime dependencies; `vue` is the only peer dependency.

Base URL: {{docsUrl}}/

### Mental model (for coding agents)

- Split **container** (e.g. `ElDialog`, `ElDrawer`, Vuetify dialog/drawer) from **content** (plain SFC / render function).
- Canonical flow: `createLayer(Container)` → `useX(Content)` → `layer.$open()` / `$confirm()` / `close()` (same for dialog / drawer / popup instances).
- Prefer the LayerInstance API for visibility/lifecycle (`dialog.visible`, `open` / `close` / `$confirm`) over a caller-side `visible` ref. Instance fields are reactive getters (not `Ref`s). The container's own visibility model is still handled internally.
- Config is layered and mergeable (`create` → `defineLayer` → `use` → `open`). Reactive configs are supported at `create` / `defineLayer` / `use` tiers; `open` / `confirm` accept plain-object snapshots only. Re-`open()` fully replaces the previous open-tier snapshot. `$open(props)` / `$confirm(props)` are props-only shorthands for `open({ props })` / `confirm({ props })`.
- Content can declare container-facing options via `defineLayer` without importing the container component. `defineLayer` must run synchronously in the setup of the component used directly as layer content; it does not configure arbitrary nested descendants.
- Each instance is associated with a **Host** that determines the Vue context inherited by layer content (including string component-name resolution: local + globals) and when the instance is fully unmounted. Creating via `useX()` / `clone()` inside `setup` binds the current component automatically; the component that later calls `open()` does not become the Host. For module-level instances, call `bindHost()` in the owning component's `setup` (e.g. page, layout, or App shell)—required before open when using string component names.
- `clone()` inherits `create` & `use` config (excluding use-tier `props.ref`; create-tier refs are kept) but not `<LayerTemplate :to>` slots registered on the source; re-deliver templates on the clone if needed.
- Host unmounting fully unmounts the layer; `keep-alive` deactivation alone does not.
- Open state and mount state are independent: an instance can be visible without a mounted portal, including during SSR or after a mount failure.

### Where to put config (tier selection)

Priority: `create` → `defineLayer` → `use` → `open` (later wins). Top-level bias: `create` / `defineLayer` top-level → **container**; `use` / `open` top-level → **content** (put the other side under `content:` / `container:`).

- **`createLayer(Container, config)` (Infra / Global)**: UI-library shell defaults — e.g. `model: 'visible'` for Element UI, default `width`, `appendToBody`. Use `adapter` only for **enforced** global overrides that callers cannot bypass via later tiers.
- **`defineLayer(config)` (Inside Content SFC)**: Content-intrinsic layer behavior — default `title` / `width` / `beforeClose` (dirty-check), and canonical `content: { closeOn: [...] }`. Keeps the content self-contained across call sites.
- **`useX(Content, config)` (Page / Call-site)**: Page-level overrides — page-specific `title`, `mode` (create/edit), page listeners (`onSuccess`), or reactive defaults (`() => ({ ... })`).
- **`open(config)` / `$open(props)` (Trigger action)**: One-shot interaction snapshots — selected-row `id`, initial form payload, or per-click overrides. Never pass reactive getters / refs here.

Quick map: content-owned close protocol → `defineLayer({ content: { closeOn } })`; page title override → `useX(…, { container: { props: { title } } })`; row `id` → `open({ props: { id } })` / `$open({ id })`.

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
  - Why: Outside `setup()` throws; in a non-root content child returns `{ exists: false }` (define config is a no-op).
  - ✅ Call synchronously at the top level of `setup()` in the component passed directly to `useX()`.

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
