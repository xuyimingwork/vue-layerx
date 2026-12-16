# vue-layerx

> Imperative Vue layers (dialogs, drawers, popups): open like routing, write content as regular components. Vue 2.7 / 3.3+ (incl. Vapor). Zero third-party deps. Peer: `vue`.

Base URL: {{docsUrl}}/

### Mental model (for coding agents)

- Split **container** (e.g. `ElDialog`, `ElDrawer`, Vuetify dialog/drawer) from **content** (plain SFC / render function).
- Canonical flow: `createLayer(Container)` → `useX(Content)` → `layer.$open()` / `$confirm()` / `close()` (same for dialog / drawer / popup instances).
- Prefer the instance API over reinventing `v-model` visibility for layers.
- Config is layered and mergeable (`create` → `defineLayer` → `use` → `open`); reactive fragments are supported on create / define / use — see Usage and Config System.
- Content can declare container-facing options via `defineLayer` without importing the container component.
