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

内容里若要再开一层自己，直接 `import` 自身会循环依赖。在 `<script setup>` 里用 `defineOptions` 声明 `name`，再用同一个组件名字符串打开。字符串和 template 里写 `<UserDetail>` 一样，会解析到当前组件：

```vue
<script setup>
defineOptions({ name: 'UserDetail' })

const friendDialog = useDialog('UserDetail')
</script>
```

这是进阶技巧，不是日常必写模式。`name` 要和传入的字符串一致。字符串组件名的解析规则见 [useLayer](/guide/reference/api#uselayer)。
