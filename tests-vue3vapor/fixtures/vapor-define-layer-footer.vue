<script setup vapor>
import { defineLayer, LayerTemplate } from 'vue-layerx'

const layer = defineLayer({
  props: { title: 'VaporDefine' },
})
</script>

<template>
  <div class="vapor-define-footer">
    body
    <LayerTemplate :to="layer" name="footer">
      <span class="vapor-define-footer-slot">footer</span>
    </LayerTemplate>
  </div>
</template>
