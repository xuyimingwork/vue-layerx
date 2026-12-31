## Usage

### Basic usage

<!-- demo: basic -->

vue-layerx splits a layer into two parts: the **layer container** (e.g. `ElDialog`) and the **layer content** (e.g. `UserForm`). The three steps below bind the container, bind the content, and open the layer; each step accepts its own config.

#### 1. Create a dedicated composable from a layer component

```ts
// src/composables/dialog.ts
import { createLayer } from 'vue-layerx'
import { ElDialog } from 'element-plus'

export const useDialog = createLayer(ElDialog)
```

You can pass config to `ElDialog`:

```ts
export const useDialog = createLayer(ElDialog, { 
  // props are passed to ElDialog as-is
  props: { width: '480px', appendToBody: true } 
})
```

Config can be reactive:

```ts
const width = ref('480px')
export const useDialog = createLayer(ElDialog, () => ({ 
  props: { width: width.value, appendToBody: true } 
}))
```

#### 2. Create a layer instance with the composable

```ts
// src/views/UserList.vue setup
import { useDialog } from '@/composables/dialog'
import UserForm from './UserForm.vue'

const dialog = useDialog(UserForm)
```

You can likewise pass config to UserForm:

```ts
const dialog = useDialog(UserForm, {
  // props are passed to UserForm as-is (onXxx listeners work too)
  props: { mode: 'edit' }
})
```

Reactivity is supported:

```ts
const mode = ref('edit')
const dialog = useDialog(UserForm, () => ({
  props: { mode: mode.value }
}))
```

You can also pass a registered component name (self-reference, global registration, etc.):

```ts
const dialog = useDialog('UserForm')
```

> Resolution rules: [useLayer](#uselayer). For self-reference without circular imports, see [Nested Self-Referencing Detail]({{docsUrl}}/en/guide/cookbook/nested-self).

You can also pass an async component so the content is loaded on first open:

```ts
import { defineAsyncComponent } from 'vue'

const UserForm = defineAsyncComponent(() => import('./UserForm.vue'))
const dialog = useDialog(UserForm)
```

> The layer opens immediately; the title, footer, etc. declared by `defineLayer` inside the content take effect once loading finishes. To load before opening, see [Async Content]({{docsUrl}}/en/guide/cookbook/dynamic-content#async-content).

#### 3. Call instance methods from anywhere

```ts
// src/views/UserList.vue setup or template

// Open the layer
dialog.$open()
// Open the layer and pass props to UserForm
dialog.$open({ id: 1 })
// Equivalent to open({ props }), i.e. $open(props) ≡ open({ props })
dialog.open({ props: { id: 1 } })

// Close the layer
dialog.close()
```

> Call these methods from anywhere within the instance's intended lifetime. The instance is bound to a Host component, which owns its context and lifecycle. See [Context & Lifecycle]({{docsUrl}}/en/guide/basics/context-lifecycle) when sharing instances across components or routes.

> Calling `$open` / `open` again while the layer is open **fully replaces** the previous open config: after `$open({ id: 1 })`, calling `$open({ mode: 'create' })` drops the `id` prop.

<!-- demo: basic-reopen -->

> `open({ ... })` accepts only a plain object (a per-open snapshot)—do not pass a function. Keep live defaults on `createLayer` / `defineLayer` / `useDialog` instead.

> `createLayer` config focuses on the layer container, while `useDialog` / `open` config focuses on the layer content. See [Config stages and priority](#config-stages-and-priority) for the full rules.

Related API: [createLayer](#createlayer) · [useLayer](#uselayer) · [LayerInstance](#layerinstance)

### Closing the layer

<!-- demo: close-on -->

There are three ways to close a layer:

1. **Manually**: call `dialog.close()`. You can also listen for content events in `props` and close when you decide (use this when the branching is more involved):

```ts
const dialog = useDialog(UserForm, {
  props: {
    onCancel: () => dialog.close(),
    onOk: (valid) => {
      if (valid) dialog.close()
    },
  },
})
```

2. **Automatically on unmount**: if `useDialog` runs inside a component's setup, the layer instance is automatically closed and unmounted when that component unmounts
3. **Configured close**: use `closeOn` to close the layer when certain events fire on the content component

A string entry closes the layer whenever the event fires:

```ts
const dialog = useDialog(UserForm, {
  closeOn: ['cancel'],
})
```

To close conditionally, use the object form and specify the condition with `when`:

```ts
const dialog = useDialog(UserForm, {
  closeOn: ['cancel', {
    event: 'ok', // the event that triggers closing the layer
    when: (valid) => valid === true, // receives the ok event's arguments; closes the layer only when it returns true
  }],
})
```

> `when` must be a synchronous function

`closeOn` does not override same-named listeners in `props`; both can be used together — your callback runs first, then the layer closes according to the rule:

```ts
useDialog(UserForm, {
  props: { onCancel },
  closeOn: ['cancel'],
})
```

Errors thrown by the listener (`onCancel`) do not prevent the layer from closing. For `closeOn` inside the content component, see [Content component config](#content-component-config).

Related API: [CloseOnRaw](#closeonraw)

### Open with a Promise and await the result

<!-- demo: confirm -->

`await dialog.$confirm({ mode: "create" })` is supported.

The layer's "open → close" then becomes the promise's "`pending` → `settled`".

By default, every way of closing the layer makes the `promise` `reject`. To resolve it, configure:

```ts
const dialog = useDialog(UserForm, {
  closeOn: ['cancel', { // the cancel event closes the layer but rejects
    event: 'ok', // the event that triggers closing the layer
    when: 'always',  // close the layer unconditionally when the ok event is received
    confirmed: true  // resolve as the layer closes
  }],
})

// When calling manually
dialog.close({ confirmed: true })
// Arguments are supported
dialog.close({ confirmed: true, args: ['any value'] })
```

With that in place:

```ts
const {
  data // first item of the args list: args[0], typed as unknown
  // ...other fields: see API LayerConfirmResult
} = await dialog.$confirm({ mode: "create" })
if (data === 'any value') {
  // ...
}
```

To also handle close scenarios other than `confirmed` (cancel, the container's close button, component unmount, etc.):

```ts
import { LayerConfirmError } from 'vue-layerx'

try {
  const { data } = await dialog.$confirm({ mode: "create" })
  // ...
} catch (e) {
  // only for TS type narrowing
  if (!(e instanceof LayerConfirmError)) throw e
  // e.code 'close' | 'busy'
  // e.result close result, only present when code is 'close'
  // e.result?.data first item of the args list: args[0]
}
```

> - Calling `confirm` / `$confirm` on a layer that is already open **rejects** immediately (`code: 'busy'`);
> - Calling `open` / `$open` on a layer opened via `confirm` / `$confirm` is ignored;
> - `confirmed` only takes effect when the layer closes; the promise cannot resolve while the layer stays open. For example, if a `when` function returns `false`, the layer stays open and the promise remains `pending`;

Related API: [LayerConfirmResult](#layerconfirmresult) · [LayerConfirmError](#layerconfirmerror) · [LayerCloseOptions](#layercloseoptions)

### Content component config

<!-- demo: define-layer -->

Close behavior, the title, and similar logic belong to the content component, so they can be configured inside it:

```ts
// src/views/UserForm.vue setup
import { defineLayer } from 'vue-layerx'

defineEmits(['ok', 'cancel'])

// Use defineLayer to configure how the content behaves inside a layer
defineLayer({
  content: {  // note: this must be wrapped in content
    closeOn: ['cancel', {
      event: 'ok',
      when: 'always',
      confirmed: true,
    }],
  },
})
```

`defineLayer` can also pass props to the layer container component:

```ts
defineLayer({
  // passed to the layer container
  props: { title: 'Edit user' },
})
```

Props can also be handled reactively:

```ts
const props = defineProps<{ mode?: 'create' | 'edit' }>()

// reactive config is supported
defineLayer(() => ({
  props: {
    title: props.mode === 'edit' ? 'Edit user' : 'New user',
  },
}))
``` 

With `defineLayer`, how the content is used inside a layer is configured in one place. The call site only creates the instance and opens it:

```ts
// src/views/UserList.vue setup
import { useDialog } from '@/composables/dialog'
import UserForm from './UserForm.vue'

const dialog = useDialog(UserForm)

// The title follows mode; close events are already configured in UserForm
dialog.$open({ mode: 'edit' })
dialog.$open({ mode: 'create' })
```

> - `defineLayer` must be called synchronously inside `setup`;
> - `defineLayer` config only takes effect when `UserForm` is the layer **content root** (including `defineAsyncComponent` inners and transparent wrappers that forward slots); it has no effect when used as a regular page component or nested under content;
> - `defineLayer` uses `VUE_LAYERX_CONTENT` as the content slot name to detect the content root — do not reuse that name

Related API: [defineLayer](#definelayer)

### Slot delivery

vue-layerx supports delivering slots via both templates and JSX. By scenario:

#### From the caller to the layer container

<!-- demo: layer-template-container -->

Template delivery uses the `LayerTemplate` component:

```vue
<!-- src/views/UserList.vue -->
<script setup lang="ts">
import { LayerTemplate } from 'vue-layerx'
import { useDialog } from '@/composables/dialog'
import UserForm from './UserForm.vue'

const dialog = useDialog(UserForm)
</script>

<template>
  <button @click="dialog.$open()">Edit</button>

  <!-- container means deliver to the layer container -->
  <LayerTemplate :to="dialog" container name="footer">
    <button @click="dialog.close()">Close</button>
  </LayerTemplate>
</template>
```

You can also pass JSX config via `useDialog`:

```tsx
const dialog = useDialog(UserForm, {
  container: {
    slots: {
      footer: () => <button onClick={() => dialog.close()}>Close</button>,
    },
  },
})
```

#### From the caller to the layer content

<!-- demo: layer-template-content -->

Without `container`, slots are delivered to the layer content component:

```vue
<!-- src/views/UserList.vue -->
<LayerTemplate :to="dialog" name="extra">
  <span>A note attached only this time</span>
</LayerTemplate>
```

Declare the slot in the layer content component:

```vue
<!-- src/views/UserForm.vue -->
<template>
  <ElForm />
  <slot name="extra" />
</template>
```

Inside `useDialog`:

```tsx
const dialog = useDialog(UserForm, {
  slots: {
    extra: () => <span>A note attached only this time</span>,
  },
})
```

#### From the layer content to the layer container

<!-- demo: layer-template -->

When using `LayerTemplate` inside layer content, set `:to` to the return value of `defineLayer()`:

```vue
<!-- src/views/UserForm.vue -->
<script setup lang="ts">
import { defineLayer, LayerTemplate } from 'vue-layerx'

const emit = defineEmits(['ok', 'cancel'])

const layer = defineLayer({
  props: { title: 'Edit user' },
})
</script>

<template>
  <ElForm />

  <LayerTemplate :to="layer" name="footer">
    <button @click="emit('ok')">OK</button>
    <button @click="emit('cancel')">Cancel</button>
  </LayerTemplate>
</template>
```

> When `<UserForm />` is used directly, content inside `LayerTemplate` is not rendered by default; add `visible-outside` to render it in place. See [Content Reuse Across Hosts]({{docsUrl}}/en/guide/cookbook/content-reuse).
>
> Compatibility: Vue 2 does not support Fragments; multiple roots (like the two buttons above) are wrapped in a `<layer-fragment>` with `display: contents`, so layout is unaffected.

You can also pass JSX config via `defineLayer`:

```tsx
const emit = defineEmits(['ok', 'cancel'])

defineLayer({
  props: { title: 'Edit user' },
  slots: {
    footer: () => (
      <>
        <button onClick={() => emit('ok')}>OK</button>
        <button onClick={() => emit('cancel')}>Cancel</button>
      </>
    ),
  },
})
```

> As in Vue, if the target component does not declare the slot, delivery still happens but nothing is rendered.

Related API: [LayerTemplate](#layertemplate) · [defineLayer](#definelayer)

### Config stages and priority

<!-- demo: config-merge -->

Recap from [Basic usage](#basic-usage): vue-layerx splits a layer into a **layer container** and **layer content**, and configures them in **stages** that follow the usage steps.

Each stage of config has a different focus, but the overall structure is the same, as shown below:

<table>
<thead>
<tr>
<th>Priority</th>
<th>Container-focused</th>
<th>Content-focused</th>
</tr>
</thead>
<tbody>
<tr>
<td>
Top to bottom<br />low to high
</td>
<td>

```js
{
  component, // container component
  props,     // container props
  slots,     // container slots (JSX)
  model,     // container v-model prop name
  content: {
    component, // content component
    props,     // content props
    slots,     // content slots (JSX)
    closeOn,   // content events that close the layer
  },
}
```

</td>
<td>

```js
{
  component, // content component
  props,     // content props
  slots,     // content slots (JSX)
  closeOn,   // content events that close the layer
  container: {
    component, // container component
    props,     // container props
    slots,     // container slots (JSX)
    model,     // container v-model prop name
  },
}
```

</td>
</tr>
<tr>
<td>Container component, global</td>
<td><code>createLayer(component, { ... })</code>
</td>
<td></td>
</tr>
<tr>
<td>Inside the content component</td>
<td><code>defineLayer({ ... })</code></td>
<td></td>
</tr>
<tr>
<td>A specific layer instance</td>
<td></td>
<td><code>useDialog(component, { ... })</code></td>
</tr>
<tr>
<td>A specific open call</td>
<td></td>
<td><code>open({ ... })</code><br /><code>confirm({ ... })</code></td>
</tr>
</tbody>
</table>

Config follows the proximity principle: the closer to a specific layer instance or a specific open call, the higher the priority.

- For the same option, higher priority overrides lower priority
- Config from different places is merged together

<table>
<thead>
<tr>
<th>Same key: override</th>
<th>Different keys: merge</th>
</tr>
</thead>
<tbody>
<tr>
<td>

```js
createLayer(ElDialog, {
  props: { title: 'Default title' },
})

const dialog = useDialog(UserForm, {
  container: { props: { title: 'User form' } },
})

dialog.open({
  component: UserDetail,
  container: { props: { title: 'Edit user' } },
})
```

</td>
<td>

```js
createLayer(ElDialog, {
  props: { width: '500px' },
})

const dialog = useDialog(UserForm, {
  props: { mode: 'detail' },
  container: { props: { title: 'User form' } },
})

dialog.open({
  props: { id: 1 },
})
```

</td>
</tr>
<tr>
<td>

```js
{
  container: {
    component: ElDialog,
    props: { title: 'Edit user' },
  },
  content: {
    component: UserDetail,
  },
}
```

</td>
<td>

```js
{
  container: {
    component: ElDialog,
    props: { width: '500px', title: 'User form' },
  },
  content: {
    component: UserForm,
    props: { id: 1, mode: 'detail' },
  },
}
```

</td>
</tr>
</tbody>
</table>

> `createLayer` also supports an `adapter` to transform the final config, typically used for `AOP` programming and globally enforced config

Related API: [LayerConfigCreate](#layerconfigcreate) · [LayerConfigUse](#layerconfiguse) · [LayerConfigContainer](#layerconfigcontainer)

### Progressive migration

<!-- demo: no-container -->

Existing projects often have components like `UserDialog` that put `<el-dialog>` and a form in a single file; callers have to pre-mount the component and maintain a `visible` state.

If you can't split it yet, just declare `LayerNoContainer` inside the component (no outer layer container is wrapped around it), and it can be opened imperatively like any regular content component:

```vue
<!-- src/views/UserDialog.vue -->
<script setup lang="ts">
import { defineLayer, LayerNoContainer } from 'vue-layerx'

defineProps<{ modelValue?: boolean }>()
const emit = defineEmits(['update:modelValue', 'success'])

defineLayer({
  component: LayerNoContainer, // no outer layer container is wrapped around it
  content: { closeOn: ['success'] },
})
</script>

<template>
  <!-- the original el-dialog + form, unchanged -->
  <el-dialog
    :model-value="modelValue"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <el-form><!-- original logic --></el-form>
  </el-dialog>
</template>
```

Callers no longer pre-mount the component or maintain `visible`; they just open it:

```ts
// src/views/UserList.vue setup
import { useDialog } from '@/composables/dialog'
import UserDialog from './UserDialog.vue'

const dialog = useDialog(UserDialog)

dialog.open({ props: { id: 1 } })
```

When you later split it into a pure form, just remove `LayerNoContainer` and the outer `el-dialog`; callers need no changes.

> - The visibility prop (per `model`, default `modelValue`) is passed through to the content component; the inner dialog's visibility field must share the `model` name, otherwise align them with `defineLayer({ component: LayerNoContainer, model: 'visible' })`;
> - If you have many such all-in-one components, you can also create a dedicated composable with `createLayer(LayerNoContainer)`, or specify it per instance with `useDialog(UserDialog, { container: { component: LayerNoContainer } })`

Related API: [LayerNoContainer](#layernocontainer) · [defineLayer](#definelayer)

### Content components outside a layer

Inside a layer, a content component configures the layer container's props and slots via `defineLayer` / `LayerTemplate`. At its core, this is **one component controlling another from a distance** (IoC): the container only declares which props / slots it accepts; the content decides what to fill in.

Outside a layer, create a link with `createLayerLink`: the container-side config a content component declares via `defineLayer` / `LayerTemplate` can be read anywhere under the same link, or rendered into a container component with `LinkContainer`.

The content component is written exactly the same way as inside a layer:

```vue
<!-- UserDetail.vue -->
<script setup lang="ts">
import { defineLayer, LayerTemplate } from 'vue-layerx'

const props = defineProps<{ userId: string }>()
const layer = defineLayer(() => ({ props: { title: `${props.userId} · User detail` } }))
</script>

<template>
  <div><!-- Detail content --></div>
  <LayerTemplate :to="layer" name="actions"><button>Reset password</button></LayerTemplate>
</template>
```

The container is just a regular component too, such as `DetailLayout.vue` (declaring a `title` prop and `<slot />` / `<slot name="actions" />` slots). Connect the two in the host with `LinkContainer` / `LinkContent`:

```vue
<script setup lang="ts">
import { createLayerLink } from 'vue-layerx'

const { LinkContainer, LinkContent } = createLayerLink()
</script>

<template>
  <!-- LinkContent renders the content component specified by as; the container-side config it declares via defineLayer / LayerTemplate can be read by components under the same link -->
  <!-- LinkContainer renders the container component DetailLayout specified by as with that config -->
  <LinkContainer :as="DetailLayout">
    <LinkContent :as="UserDetail" user-id="1" />
  </LinkContainer>
</template>
```

The `title` and `actions` declared by `UserDetail` land on `DetailLayout`; the same `UserDetail` can still be opened directly with `useDialog(UserDetail)` — one content component, reused in multiple places.

If you only want to read a specific slot or prop, keep `LinkContent` to declare the config, then read them separately with `LinkSlot` and `getLinkProp`:

```vue
<script setup lang="ts">
import { createLayerLink } from 'vue-layerx'

const { LinkContent, LinkSlot, getLinkProp, getLink } = createLayerLink()
</script>

<template>
  <h1>{{ getLinkProp('title', 'User detail') }}</h1>
  <LinkContent :as="UserDetail" user-id="1" />
  <LinkSlot name="actions" />
  <!-- Whole-group forwarding: getLink().props / getLink().slots apply no fallback; missing values are {} for both -->
  <DetailPanel v-bind="getLink().props" :has-actions="Boolean(getLink().slots.actions)" />
</template>
```

Related API: [createLayerLink](#createlayerlink) · [defineLayer](#definelayer) · [LayerTemplate](#layertemplate)
