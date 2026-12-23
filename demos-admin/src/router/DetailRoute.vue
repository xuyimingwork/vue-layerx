<script setup lang="ts">
import { useRoute } from 'vue-router'
import { createLayerLink } from 'vue-layerx'
import DetailLayout from '@/layout/DetailLayout.vue'

const route = useRoute()
const { LinkContainer, LinkContent } = createLayerLink()
</script>

<template>
  <LinkContainer :as="DetailLayout">
    <RouterView v-slot="{ Component }">
      <LinkContent
        v-if="Component"
        :as="Component"
        :key="route.fullPath"
      />
    </RouterView>
  </LinkContainer>
</template>
