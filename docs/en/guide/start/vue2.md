# Vue 2.7 Compatibility

`vue-layerx@1.1+` supports both Vue 2.7 and Vue 3.3+ in a single package with the same public API. You can follow the Vue 3 docs directly ([Getting Started](/en/guide/start/getting-started), [Usage](/en/guide/basics/usage)); below are the only differences to keep in mind.

## Installation

```bash
pnpm add vue-layerx
# requires vue@^2.7
```

```ts
import { createLayer } from 'vue-layerx'
```

Import directly from the main entry—there is no `vue-layerx/vue2` subpath.

## Differences from Vue 3

| Scenario | Vue 3 | Vue 2.7 |
|------|-------|---------|
| Default container `model` | `modelValue` | `value` |
| Swapping `container.component` while open | Content state is preserved | Content remounts and state is lost |

## Container `model`

Vue 2.7 binds visibility via `value` / `input` by default, so `model` can usually be omitted. When using components like Element UI's Dialog that rely on `visible`, declare it explicitly:

```ts
// Vue 2.7 default (can be omitted)
const usePopup = createLayer(MyPopup)

// Element UI Dialog
const useDialog = createLayer(ElDialog, { model: 'visible' })
```

## Official Demos

- [Vue 2.7 + Element UI](/demos/vue2/)
- [Vue 3 + Element Plus](/demos/vue3/)
- [AI Chat scenario](/demos/chat/)
- [Admin scenario](/demos/admin/)

## Support Status

Although Vue 2 has reached EOL, Vue 2.7 remains an official runtime target of this library and compatibility issues will continue to be fixed.

Critical paths are covered by Vue 2.7 integration tests; see [Testing & Coverage](/en/guide/reference/testing). For the architectural background, see [ADR 0008](https://github.com/xuyimingwork/vue-layerx/blob/main/docs/adr/0008-vue-2-7-adaptation.md).
