## Comparison

### vs. the traditional approach

The traditional approach usually wraps the dialog and its content into a `UserDialog`, which brings a few problems:

- **Manual forwarding**: the component has to forward dialog attributes by hand
- **Verbose calls**: the caller pre-mounts the component, maintains a `visible` state, and passes arguments through intermediate variables
- **Hard to reuse**: content is bound to the dialog, so switching dialogs or reusing the content outside one means splitting it apart again

vue-layerx decouples the two, dialog attributes are configured on the container, while the content component focuses purely on business logic:

<table>
<thead>
<tr>
<th>Traditional</th>
<th>vue-layerx</th>
</tr>
</thead>
<tbody>
<tr>
<td>

```vue
<!-- UserDialog.vue -->
<script setup lang="ts">
defineOptions({ inheritAttrs: false })
const visible = defineModel<boolean>()
defineProps<{ id?: number }>()
</script>

<template>
  <!-- forward dialog attributes such as width -->
  <ElDialog
    v-bind="$attrs"
    v-model="visible"
    title="Edit user"
  >
    <ElForm />
  </ElDialog>
</template>
```

</td>
<td>

```vue
<!-- UserForm.vue -->
<script setup lang="ts">
defineProps<{ id?: number }>()
defineLayer({ props: { title: 'Edit user' } })
</script>

<template>
  <ElForm />
</template>
```

</td>
</tr>
<tr>
<td>

```vue
<!-- UserList.vue -->
<script setup lang="ts">
const visible = ref(false)
const currentId = ref<number>()

function edit(id: number) {
  currentId.value = id
  visible.value = true
}
</script>

<template>
  <UserDialog
    v-model="visible"
    :id="currentId"
    width="600px"
  />
</template>
```

</td>
<td>

```vue
<!-- UserList.vue -->
<script setup lang="ts">
const dialog = useDialog(UserForm, {
  container: { props: { width: '600px' } },
})

function edit(id: number) {
  dialog.$open({ id })
}
</script>
```

</td>
</tr>
</tbody>
</table>

### vs. other imperative solutions

Common imperative dialog solutions mostly mount components dynamically via `render`, which often disconnects them from the call-site context. vue-layerx also mounts independently, but bridges the call-site component context and manages the container and content separately:

| Aspect | Traditional | Common imperative solutions | vue-layerx |
| --- | --- | --- | --- |
| Imperative open | ❌ | ✅ | ✅ |
| Container / content split | ❌ Content lives in the dialog template | ⚠️ Container is usually built in | ✅ Container and content defined and reused independently |
| Works with existing dialogs | ✅ | ⚠️ Mostly built-in dialogs, or require re-wrapping | ✅ Pass ElDialog and similar components directly |
| Template slots | ✅ | ❌ Usually render functions only | ✅ Templates / JSX both work |
| Context inheritance | ✅ | ⚠️ Component-level provide is lost; plugins often need re-registering | ✅ Automatically inherits provide, `$router`, etc. from the call site |
| DevTools | ✅ | ⚠️ Support varies | ✅ Inspectable in Vue DevTools |

Further reading: [Why Imperative Dialogs](https://xuyimingwork.github.io/vue-layerx/en/guide/extra/why-imperative)
