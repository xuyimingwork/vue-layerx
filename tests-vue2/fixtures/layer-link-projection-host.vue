<script lang="ts">
export default { name: 'LayerLinkProjectionHost' }
</script>

<script setup lang="ts">
import { createLayerLink } from 'vue-layerx'
import LayerLinkContent from './layer-link-content.vue'
import LayerLinkDialog from './layer-link-dialog.vue'

const { LinkContainer, LinkContent, getLinkProp } = createLayerLink()
</script>

<template>
  <div>
    <LinkContent :as="LayerLinkContent" />
    <LinkContainer :as="LayerLinkDialog" />
    <span class="link-title">{{ getLinkProp('title', '') }}</span>
  </div>
</template>
