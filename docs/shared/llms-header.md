# vue-layerx

> Imperative Vue layers (dialogs, drawers, popups): open with a call-site API similar to navigation—pass per-open props, then close or await a result. Write content as regular components. Vue 2.7 / 3.3+ (incl. Vapor). No additional runtime dependencies; `vue` is the only peer dependency.

Base URL: {{docsUrl}}/

### Mental model (for coding agents)

- Split **container** (e.g. `ElDialog`, `ElDrawer`, Vuetify dialog/drawer) from **content** (plain SFC / render function).
- Canonical flow: `createLayer(Container)` → `useX(Content)` → `layer.$open()` / `$confirm()` / `close()` (same for dialog / drawer / popup instances).
- Prefer the LayerInstance API for managing layer visibility and lifecycle, instead of manually maintaining caller-side `v-model` state. The container's own visibility model is still handled internally.
- Config is layered and mergeable (`create` → `defineLayer` → `use` → `open`). Reactive configs are supported at `create` / `defineLayer` / `use` tiers; `open` / `confirm` accept plain-object snapshots only.
- Content can declare container-facing options via `defineLayer` without importing the container component. `defineLayer` must run synchronously in the setup of the component used directly as layer content; it does not configure arbitrary nested descendants.
- Each instance is associated with a **Host** that determines the Vue context inherited by layer content (including string component-name resolution: local + globals) and when the instance is fully unmounted. Creating via `useX()` / `clone()` inside `setup` binds the current component automatically; the component that later calls `open()` does not become the Host. For module-level instances, call `bindHost()` in the owning component's `setup` (e.g. page, layout, or App shell)—required before open when using string component names.
- `clone()` inherits `create` & `use` config (excluding use-tier `props.ref`; create-tier refs are kept) but not `<LayerTemplate :to>` slots registered on the source; re-deliver templates on the clone if needed.
- Host unmounting fully unmounts the layer; `keep-alive` deactivation alone does not.
- Open state and mount state are independent: an instance can be visible without a mounted portal, including during SSR or after a mount failure.

See the relevant guide sections for detailed behavior and constraints.
