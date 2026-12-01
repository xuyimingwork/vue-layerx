<script setup lang="ts">
import { defineLayer } from 'vue-layerx'

defineProps<{ note?: string }>()

defineLayer({
  props: { title: 'defineLayer 标题', width: '420px' },
})
</script>

<template>
  <p style="margin: 0">内容 note：{{ note ?? '（无）' }}</p>
</template>
