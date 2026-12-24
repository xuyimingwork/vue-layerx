<script setup vapor>
import { defineLayer, LayerTemplate } from 'vue-layerx'

const props = defineProps({
  userId: { type: String, default: '' },
})

const layer = defineLayer(() => ({
  props: {
    title: `Vapor:${props.userId || 'form'}`,
  },
}))
</script>

<template>
  <div class="vapor-link-content">
    <span class="vapor-link-body">{{ props.userId || 'form' }}</span>
    <LayerTemplate :to="layer" name="footer">
      <span class="vapor-link-footer">footer</span>
    </LayerTemplate>
    <LayerTemplate :to="layer" name="actions">
      <span class="vapor-link-action">action</span>
    </LayerTemplate>
  </div>
</template>
