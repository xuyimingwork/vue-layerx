<script setup lang="ts">
import { h } from 'vue'
import { defineLayer } from 'vue-layerx'

defineOptions({ name: 'LayerLinkContent' })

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
