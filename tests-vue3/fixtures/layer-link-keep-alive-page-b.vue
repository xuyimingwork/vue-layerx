<script setup lang="ts">
import { defineLayer, LayerTemplate } from 'vue-layerx'

defineOptions({ name: 'LayerLinkKeepAlivePageB' })

const layer = defineLayer({ props: { title: 'TitleB' } })
</script>

<template>
  <div class="keep-alive-defined">
    <span class="keep-alive-label">TitleB</span>
    <LayerTemplate :to="layer" name="actions">
      <button class="keep-alive-action-b">TitleB action</button>
    </LayerTemplate>
    <LayerTemplate :to="layer" name="footer">
      <button class="keep-alive-footer-b">TitleB footer</button>
    </LayerTemplate>
  </div>
</template>
