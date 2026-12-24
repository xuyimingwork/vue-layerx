<script lang="ts">
export default { name: 'LayerLinkLocalSlotHost' }
</script>

<script setup lang="ts">
import { createLayerLink } from 'vue-layerx'
import LayerLinkContent from './layer-link-content.vue'
import LayerLinkDialog from './layer-link-dialog.vue'

defineProps({ showFooter: Boolean })

const { LinkContainer, LinkContent } = createLayerLink()
</script>

<template>
  <LinkContainer :as="LayerLinkDialog">
    <LinkContent :as="LayerLinkContent" />
    <template #footer>
      <button v-if="showFooter" class="local-footer">Local</button>
    </template>
  </LinkContainer>
</template>
