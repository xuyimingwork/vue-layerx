<script setup>
import DemoBlock from '@docs/.vitepress/theme/components/DemoBlock.vue'
import Demo from '@docs/examples/nested-self/App.vue'
import AppSource from '@docs/examples/nested-self/App.vue?raw'
import DetailSource from '@docs/examples/nested-self/UserDetail.vue?raw'
import MessagesSource from '@docs/examples/nested-self/messages.ts?raw'
</script>

# 嵌套同款详情

好友详情、关联单据、组织树点进下一级——**同一份** `UserDetail`：页内嵌入、弹层打开、再叠一层同款。每层独立 instance，互不影响。

<DemoBlock
  :demo="Demo"
  :files="[
    { name: 'App.vue', code: AppSource },
    { name: 'UserDetail.vue', code: DetailSource },
    { name: 'messages.ts', code: MessagesSource },
  ]"
/>

内容里若要 `useDialog(自己)`，直接 `import` 自身会循环依赖。一种写法是：

```ts
const Self = getCurrentInstance()!.type as Component
const friendDialog = useDialog(Self)
```

这是进阶技巧，不是日常必写模式。
