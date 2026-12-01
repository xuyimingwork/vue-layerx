# Examples

## Basic usage

<DemoTry id="basic" />

vue-layerx splits a layer into two parts: the **layer container** (e.g. `ElDialog`) and the **layer content** (e.g. `UserForm`). The three steps below bind the container, bind the content, and open the layer; each step accepts its own config.

### 1. Create a dedicated composable from a layer component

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

### 2. Create a layer instance with the composable

```ts
// src/views/UserList.vue setup
import { useDialog } from '@/composables/dialog'
import UserForm from './UserForm.vue'

const dialog = useDialog(UserForm)
```

You can likewise pass config to UserForm:

```ts
const dialog = useDialog(UserForm, {
  // props are passed to UserForm as-is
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

### 3. Call instance methods anywhere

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

> Calling `$open` / `open` again while the layer is open **fully replaces** the previous open config: after `$open({ id: 1 })`, calling `$open({ mode: 'create' })` drops the `id` prop.

<DemoTry id="basic-reopen" />

> `open({ ... })` accepts only a plain object (a per-open snapshot)—do not pass a function. Keep live defaults on `createLayer` / `defineLayer` / `useDialog` instead.

> `createLayer` config focuses on the layer container, while `useDialog` / `open` config focuses on the layer content. See [Config stages and priority](#config-stages-and-priority) for the full rules.

Related API: <ApiRef label="createLayer" slug="createlayer" /> · <ApiRef label="useLayer" slug="uselayer" /> · <ApiRef label="LayerInstance" slug="layerinstance" />

## Closing the layer

<DemoTry id="close-on" />

There are three ways to close a layer:

1. **Manually**: call `dialog.close()`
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

Errors thrown by the listener (`onCancel`) do not prevent the layer from closing. If you need to control whether it closes, omit `closeOn` for that event and call the instance's `close` inside the listener (`onCancel`). For `closeOn` inside the content component, see [Content component config](#content-component-config).

Related API: <ApiRef label="CloseOnRaw" slug="closeonraw" />

## Open with a Promise and await the result

<DemoTry id="confirm" />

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

Related API: <ApiRef label="LayerConfirmResult" slug="layerconfirmresult" /> · <ApiRef label="LayerConfirmError" slug="layerconfirmerror" /> · <ApiRef label="LayerCloseOptions" slug="layercloseoptions" />

## Content component config

<DemoTry id="define-layer" />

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
> - `defineLayer` config only takes effect when `UserForm` is used **directly as** the layer content; it has no effect when `UserForm` is used as an ordinary component (e.g. nested inside another layer content component)

Related API: <ApiRef label="defineLayer" slug="definelayer" />

## Slot delivery

vue-layerx supports delivering slots via both templates and JSX. By scenario:

### From the caller to the layer container

<DemoTry id="layer-template-container" />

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

### From the caller to the layer content

<DemoTry id="layer-template-content" />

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

### From the layer content to the layer container

<DemoTry id="layer-template" />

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

> Templates wrapped in LayerTemplate only take effect when UserForm is the layer content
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

Related API: <ApiRef label="LayerTemplate" slug="layertemplate" /> · <ApiRef label="defineLayer" slug="definelayer" />

## Config stages and priority

<DemoTry id="config-merge" />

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

Related API: <ApiRef label="LayerConfigCreate" slug="layerconfigcreate" /> · <ApiRef label="LayerConfigUse" slug="layerconfiguse" /> · <ApiRef label="LayerConfigContainer" slug="layerconfigcontainer" />

## Progressive migration

<DemoTry id="no-container" />

Existing projects often have components like `UserDialog` that put `<el-dialog>` and a form in a single file; callers have to pre-mount the component and maintain a `visible` state.

If you can't split it yet, just declare `LayerNoContainer` inside the component (no outer layer container is wrapped around it), and it can be opened imperatively like any ordinary content component:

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

> - The visibility prop (per `model`, default `modelValue`) is projected onto the content component; the inner dialog's visibility field must share the `model` name, otherwise align them with `defineLayer({ component: LayerNoContainer, model: 'visible' })`;
> - If you have many such all-in-one components, you can also create a dedicated composable with `createLayer(LayerNoContainer)`, or specify it per instance with `useDialog(UserDialog, { container: { component: LayerNoContainer } })`

Related API: <ApiRef label="LayerNoContainer" slug="layernocontainer" /> · <ApiRef label="defineLayer" slug="definelayer" />
