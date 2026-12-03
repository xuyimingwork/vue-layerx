<!-- 由 scripts/sync-shared-docs.mjs 从 docs/shared/zh/comparison.md 生成，请勿手动修改 -->
# 对比

## 与传统写法

传统写法通常把弹窗和内容封装成 `UserDialog`，这会带来几个问题：

- **手动透传**：组件内要手动透传弹窗属性
- **调用繁琐**：调用方要预埋组件、维护 `visible` 状态，并通过中间变量传参
- **难以复用**：内容与弹窗绑定，想换个弹窗或脱离弹窗复用时只能再拆一次

vue-layerx 将两者解耦，弹窗属性统一交给容器配置，内容组件只专注业务逻辑：

<table>
<thead>
<tr>
<th>传统写法</th>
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
  <!-- 透传 width 等弹窗属性 -->
  <ElDialog
    v-bind="$attrs"
    v-model="visible"
    title="编辑用户"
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
defineLayer({ props: { title: '编辑用户' } })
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

## 与其它命令式方案

常见的命令式弹窗方案多基于 `render` 动态挂载渲染组件，往往与调用处的上下文脱节。vue-layerx 同样独立挂载，但会桥接调用处的组件上下文，并把容器与内容拆开管理：

| 对比项 | 传统写法 | 常见命令式方案 | vue-layerx |
| --- | --- | --- | --- |
| 命令式打开 | ❌ | ✅ | ✅ |
| 容器与内容拆分 | ❌ 内容写在弹窗模板内 | ⚠️ 容器通常内置 | ✅ 容器、内容独立定义与复用 |
| 适配项目已有弹窗 | ✅ | ⚠️ 多为内置弹窗，或需二次封装 | ✅ 直接传入 ElDialog 等组件 |
| 模板插槽 | ✅ | ❌ 通常只能写渲染函数 | ✅ 模板 / JSX 均可 |
| 上下文继承 | ✅ | ⚠️ 丢失组件级 provide，常需重新注册插件 | ✅ 自动继承调用处的 provide、$router 等 |
| 开发者工具 | ✅ | ⚠️ 支持程度不一 | ✅ 可在 Vue DevTools 中查看 |

延伸阅读：[为什么是命令式弹窗](https://xuyimingwork.github.io/vue-layerx/guide/extra/why-imperative)
