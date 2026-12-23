<script setup lang="ts">
import { defineLayer } from 'vue-layerx'

defineOptions({ name: 'LayerLinkPropContent' })

const props = defineProps<{
  userId?: string
}>()

defineLayer(() => ({
  props: {
    title: props.userId ? `FromVNode:${props.userId}` : 'FromDefine',
  },
}))
</script>

<template>
  <span class="form">{{ userId ?? 'form' }}</span>
</template>
