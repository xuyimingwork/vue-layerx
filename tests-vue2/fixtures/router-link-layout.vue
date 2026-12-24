<script lang="ts">
export default { name: 'RouterLinkLayout' }
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { RouterView } from 'vue-router'
import { useRoute } from 'vue-router/composables'
import { createLayerLink } from 'vue-layerx'
import RouterLinkPageShell from './router-link-page-shell.vue'

const route = useRoute()
const { LinkContainer, LinkContent } = createLayerLink()

const isContentHost = computed(() => route.meta?.contentHost === true)
</script>

<template>
  <div class="router-link-layout">
    <LinkContainer v-if="isContentHost" :as="RouterLinkPageShell">
      <LinkContent :as="RouterView" />
    </LinkContainer>
    <RouterView v-else />
  </div>
</template>
