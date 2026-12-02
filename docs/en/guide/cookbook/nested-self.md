<script setup>
import DemoBlock from '@docs/.vitepress/theme/components/DemoBlock.vue'
import Demo from '@docs/examples/nested-self/App.vue'
import AppSource from '@docs/examples/nested-self/App.vue?raw'
import DetailSource from '@docs/examples/nested-self/UserDetail.vue?raw'
import MessagesSource from '@docs/examples/nested-self/messages.ts?raw'
</script>

# Nested Self-Referencing Detail

Friend profiles, related orders, drilling down an org tree—the **same** `UserDetail` component can be embedded inline, opened in a layer, and recursively stacked in another layer of itself. Each layer has its own independent instance.

<DemoBlock
  :demo="Demo"
  :files="[
    { name: 'App.vue', code: AppSource },
    { name: 'UserDetail.vue', code: DetailSource },
    { name: 'messages.ts', code: MessagesSource },
  ]"
/>

If a content component wants to call `useDialog(Self)`, directly importing itself causes a circular dependency. One way around it is:

```ts
const Self = getCurrentInstance()!.type as Component
const friendDialog = useDialog(Self)
```

This is an advanced technique, not something needed in everyday usage.
