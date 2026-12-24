<script setup lang="ts">
import { defineLayer, LayerTemplate } from 'vue-layerx'

defineOptions({ name: 'LayerLinkKeepAlivePageA' })

const layer = defineLayer({ props: { title: 'TitleA' } })
</script>

<template>
  <div class="keep-alive-defined">
    <span class="keep-alive-label">TitleA</span>
    <LayerTemplate :to="layer" name="actions">
      <button class="keep-alive-action-a">TitleA action</button>
    </LayerTemplate>
    <LayerTemplate :to="layer" name="footer">
      <button class="keep-alive-footer-a">TitleA footer</button>
    </LayerTemplate>
  </div>
</template>
