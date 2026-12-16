# Getting Started

Open layers imperatively: keep using your project's Dialog / Drawer as the container, and write content as a regular Vue component. See [Comparison](/en/guide/start/comparison) for how this differs from the traditional approach.

## Installation

```bash
pnpm add vue-layerx
# or
npm install vue-layerx
```

Requires Vue `^3.3.0` or `^2.7.0`. The public API is the same for both; a few runtime defaults differ (e.g. container `model`). See [Vue 2.7](/en/guide/start/vue2).

## Three Steps to Start

```ts
import { createLayer } from 'vue-layerx'
import { ElDialog } from 'element-plus'
import HelloWorld from './HelloWorld.vue'

// 1. Bind the container to get a composable
const useDialog = createLayer(ElDialog)

// 2. Bind the content to get a layer instance
const dialog = useDialog(HelloWorld)

// 3. Open imperatively
dialog.$open()
```

Typically, step 1 is extracted into `composables/dialog.ts`, and each page only performs steps 2 and 3.

<DemoTry id="getting-started" />

## Container vs. Content

| | Responsibility | Examples |
|--|------|------|
| **Container** | Visibility, backdrop, header bar, etc. | `ElDialog`, `ElDrawer`, project-level `BaseDialog` |
| **Content** | Regular business component, reusable inline | `HelloWorld`, `UserForm` |

```text
createLayer(Container) → useDialog(Content) → dialog.$open()
```

## Next Steps

See [Usage](/en/guide/basics/usage) for the full guide. You can also check [Comparison](/en/guide/start/comparison) or the [API Reference](/en/guide/reference/api).
