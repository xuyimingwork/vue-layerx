<script lang="ts">
export default { name: 'LayerLinkDialog' }
</script>

<script setup lang="ts">
defineProps({ title: String })
const emit = defineEmits(['click'])
</script>

<template>
  <section class="dialog" :title="title" @click="emit('click')">
    <header class="title">{{ title }}</header>
    <slot />
    <slot name="footer" />
  </section>
</template>
