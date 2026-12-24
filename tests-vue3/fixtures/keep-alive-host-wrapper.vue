<script setup lang="ts">
import { computed } from 'vue'
import KeepAliveHostOther from './keep-alive-host-other.vue'
import KeepAliveHostPage from './keep-alive-host-page.vue'

defineOptions({ name: 'KeepAliveHostWrapper' })

const props = defineProps<{
  page: 'host' | 'other'
}>()

const pages = {
  host: KeepAliveHostPage,
  other: KeepAliveHostOther,
}

const current = computed(() => pages[props.page])
</script>

<template>
  <KeepAlive>
    <component :is="current" :key="page" />
  </KeepAlive>
</template>
