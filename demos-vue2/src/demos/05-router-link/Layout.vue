<script setup lang="ts">
import { computed } from 'vue'
import { RouterView } from 'vue-router'
import { useRoute, useRouter } from 'vue-router/composables'
import { createLayerLink } from 'vue-layerx'
import PageShell from './PageShell.vue'

const route = useRoute()
const router = useRouter()
const { LinkContainer, LinkContent } = createLayerLink()

const isContentHost = computed(() => route.meta?.contentHost === true)

function backToCatalog() {
  void router.push({ name: 'catalog' })
}
</script>

<template>
  <div class="router-link-demo">
    <header class="router-link-demo__bar">
      <el-button type="text" @click="backToCatalog">← 返回示例列表</el-button>
      <span>Vue 2 · <code>LinkContent :as="RouterView"</code></span>
    </header>

    <LinkContainer v-if="isContentHost" :as="PageShell">
      <LinkContent :as="RouterView" />
    </LinkContainer>
    <RouterView v-else />
  </div>
</template>

<style scoped>
.router-link-demo {
  max-width: 720px;
  margin: 0 auto;
  padding: 24px;
}

.router-link-demo__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
  font-size: 13px;
  color: var(--pg-muted);
}
</style>
