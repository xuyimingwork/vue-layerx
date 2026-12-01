<script setup lang="ts">
import { defineLayer } from 'vue-layerx'

defineProps<{
  note?: string
  id?: number
}>()

defineLayer({
  props: { title: 'defineLayer 标题', width: '420px' },
})
</script>

<template>
  <p style="margin: 0 0 6px">内容 note：{{ note ?? '（无）' }}</p>
  <p style="margin: 0; color: var(--el-text-color-secondary); font-size: 13px">
    内容 id：{{ id ?? '（无）' }}
  </p>
</template>
