<script setup lang="ts">
import { defineLayer } from 'vue-layerx'

defineOptions({ name: 'TieredModeContent' })
defineProps({ message: String, mode: String, tone: String, locale: String })

defineLayer({ content: { props: { locale: 'zh' } } })
</script>

<template>
  <motion-div class="content">
    <span class="msg">{{ message }}</span>
    <span class="mode">{{ mode }}</span>
    <span class="tone">{{ tone }}</span>
    <span class="locale">{{ locale }}</span>
  </motion-div>
</template>
