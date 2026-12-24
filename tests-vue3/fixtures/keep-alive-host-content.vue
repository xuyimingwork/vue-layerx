<script setup lang="ts">
import { defineLayer, LayerTemplate } from 'vue-layerx'

defineOptions({ name: 'KeepAliveHostContent' })

const layer = defineLayer({ props: { title: 'HostKeepAliveTitle' } })
</script>

<template>
  <div class="keep-alive-host-content">
    <span class="keep-alive-host-body">body</span>
    <LayerTemplate :to="layer" name="footer">
      <button class="keep-alive-host-footer">ok</button>
    </LayerTemplate>
  </div>
</template>
