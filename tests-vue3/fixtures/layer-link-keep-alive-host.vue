<script setup lang="ts">
import { computed } from 'vue'
import { createLayerLink } from 'vue-layerx'
import LayerLinkBareContent from './layer-link-bare-content.vue'
import LayerLinkDialog from './layer-link-dialog.vue'
import LayerLinkKeepAlivePageA from './layer-link-keep-alive-page-a.vue'
import LayerLinkKeepAlivePageB from './layer-link-keep-alive-page-b.vue'
import LayerLinkTemplateContent from './layer-link-template-content.vue'

defineOptions({ name: 'LayerLinkKeepAliveHost' })

const props = defineProps<{
  page: 'detail' | 'bare' | 'a' | 'b'
  max?: number
}>()

const { LinkContainer, LinkContent, LinkSlot, getLinkProp } = createLayerLink()

const pages = {
  detail: LayerLinkTemplateContent,
  bare: LayerLinkBareContent,
  a: LayerLinkKeepAlivePageA,
  b: LayerLinkKeepAlivePageB,
}

const as = computed(() => pages[props.page])
</script>

<template>
  <div>
    <KeepAlive :max="max">
      <LinkContent :as="as" :key="page" />
    </KeepAlive>
    <LinkContainer :as="LayerLinkDialog" />
    <LinkSlot name="actions" />
    <LinkSlot name="footer" />
    <span class="link-title">{{ getLinkProp('title', '') }}</span>
  </div>
</template>
