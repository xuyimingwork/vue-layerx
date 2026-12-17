### Pitfalls (do NOT generate)

One-line rules for coding agents. Full ❌/✅ examples live in `llms-full.txt` (same section) and the linked guides.

- **Caller-side `visible` / treating `dialog.visible` as a `Ref`**: use instance getters (`dialog.visible`), `watch(() => dialog.visible, ...)`, or `await dialog.$confirm()` — not a parallel `ref` or `.value`.
- **`open()` / `confirm()` config must be a plain snapshot**: never pass a function, getter, or `ref`; put live defaults in `create` / `defineLayer` / `use`.
- **Re-`open()` replaces the previous open-tier snapshot** (no merge): pass the full snapshot, or keep stable fields in earlier tiers.
- **`closeOn` belongs under `content:` in `defineLayer`**: top-level `closeOn` targets the container and is ignored.
- **`defineLayer()` only in content-root `setup()`**: sync top-level of the component passed to `useX()` / async inner / dual-channel HOC — not `onMounted`, not nested children; do not reuse content prop/slot name `VUE_LAYERX_CONTENT`.
- **`closeOn` object entries require `when`**: prefer string/`true` shorthands when always closing.
- **`$open(props)` / `$confirm(props)` are props-only**: use `open({ props, container, ... })` when setting container or slots.
- **`bindHost()` sync in long-lived `setup()`**: not in lifecycle hooks, handlers, or short-lived row cells.
- **Module-level string component names need a Host**: import the component, or `bindHost()` in the app/layout shell.

See Usage / Context & Lifecycle for detailed behavior and constraints.
