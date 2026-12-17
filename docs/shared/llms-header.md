# vue-layerx

> Imperative Vue layers (dialogs, drawers, popups): open with a call-site API similar to navigation—pass per-open props, then close or await a result. Write content as regular components.

### Key facts

- Package: `vue-layerx`
- Supported: Vue ^2.7 / ^3.3+ (incl. Vapor); `vue` is the only peer dependency; no extra runtime dependencies
- Install: `npm i vue-layerx` · `pnpm add vue-layerx` · `yarn add vue-layerx`
- Docs: {{docsUrl}}/
- Repo: https://github.com/xuyimingwork/vue-layerx
- npm: https://www.npmjs.com/package/vue-layerx
- Changelog: {{docsUrl}}/changelog

Base URL: {{docsUrl}}/

### Mental model (for coding agents)

- Split **container** (e.g. `ElDialog`, `ElDrawer`, Vuetify dialog/drawer) from **content** (plain SFC / render function).
- Canonical flow: `createLayer(Container)` → `useX(Content)` → `layer.$open()` / `$confirm()` / `close()` (same for dialog / drawer / popup instances).
- Prefer the LayerInstance API for visibility/lifecycle (`dialog.visible`, `open` / `close` / `$confirm`) over a caller-side `visible` ref. Instance fields are reactive getters (not `Ref`s). The container's own visibility model is still handled internally.
- Config is layered and mergeable (`create` → `defineLayer` → `use` → `open`). Reactive configs are supported at `create` / `defineLayer` / `use` tiers; `open` / `confirm` accept plain-object snapshots only. Re-`open()` fully replaces the previous open-tier snapshot. `$open(props)` / `$confirm(props)` are props-only shorthands for `open({ props })` / `confirm({ props })`.
- Content can declare container-facing options via `defineLayer` without importing the container component. `defineLayer` must run synchronously in the setup of the **content root** (the component passed to `useX` / `open`, including `defineAsyncComponent` inners and transparent wrappers that forward both attrs and slots); it does not configure arbitrary nested descendants. `defineLayer` detects the content root via the prop/slot name `VUE_LAYERX_CONTENT` — do not reuse that name.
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
