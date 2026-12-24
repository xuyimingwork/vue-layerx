<script lang="ts">
export default { name: 'RouterLinkDetail' }
</script>

<script setup lang="ts">
import { defineLayer, LayerTemplate } from 'vue-layerx'

const props = defineProps<{
  userId: string
}>()

const layer = defineLayer(() => ({
  props: { title: `${props.userId} · 用户详情` },
}))
</script>

<template>
  <div class="router-link-detail">
    <p class="detail-user">{{ userId }}</p>
    <LayerTemplate :to="layer" name="actions">
      <button class="router-link-action">mark</button>
    </LayerTemplate>
  </div>
</template>
