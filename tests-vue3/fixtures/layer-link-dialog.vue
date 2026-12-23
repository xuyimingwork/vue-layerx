<script setup lang="ts">
defineOptions({ name: 'LayerLinkDialog' })
defineProps({ title: String })
</script>

<template>
  <section class="dialog" :title="title">
    <header class="title">{{ title }}</header>
    <slot />
    <slot name="footer" :ok="true" />
  </section>
</template>
