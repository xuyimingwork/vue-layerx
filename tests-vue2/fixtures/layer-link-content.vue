<script lang="ts">
export default { name: 'LayerLinkContent' }
</script>

<script setup lang="ts">
import { h } from 'vue'
import { defineLayer } from 'vue-layerx'

defineLayer({
  props: { title: 'FromDefine' },
  slots: {
    footer: () => h('button', { class: 'projected-footer' }, 'Save'),
    default: () => h('p', { class: 'projected-default' }, 'Projected'),
  },
})
</script>

<template>
  <span class="form">form</span>
</template>
