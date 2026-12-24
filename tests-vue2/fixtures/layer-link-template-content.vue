<script lang="ts">
export default { name: 'LayerLinkTemplateContent' }
</script>

<script setup lang="ts">
import { defineLayer, LayerTemplate } from 'vue-layerx'

const props = defineProps<{
  userId?: string
}>()

const layer = defineLayer(() => ({
  props: {
    title: props.userId ? `FromTemplate:${props.userId}` : 'FromTemplate',
  },
}))
</script>

<template>
  <div class="content">
    <span class="form">{{ userId ? userId : 'form' }}</span>
    <LayerTemplate :to="layer" name="footer">
      <button class="template-footer">Reset</button>
    </LayerTemplate>
    <LayerTemplate :to="layer" name="actions">
      <button class="template-action">Action</button>
    </LayerTemplate>
  </div>
</template>
