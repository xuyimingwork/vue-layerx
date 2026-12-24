<script setup vapor>
const props = defineProps({
  title: { type: String, default: '' },
})
</script>

<template>
  <section class="vapor-link-dialog" :data-title="props.title">
    <header class="vapor-link-title">{{ props.title }}</header>
    <div class="vapor-link-default"><slot /></div>
    <footer class="vapor-link-actions"><slot name="footer" /></footer>
  </section>
</template>
