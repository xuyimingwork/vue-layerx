<script setup lang="ts">
import { onMounted } from 'vue'
import { createLayer } from 'vue-layerx'
import Container from './container.vue'
import KeepAliveHostContent from './keep-alive-host-content.vue'

defineOptions({ name: 'KeepAliveHostPage' })

const useLayer = createLayer(Container)
const dialog = useLayer(KeepAliveHostContent)

onMounted(() => {
  dialog.open()
})
</script>

<template>
  <div class="keep-alive-host-page">host</div>
</template>
