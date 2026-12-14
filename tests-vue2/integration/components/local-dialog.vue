<script lang="ts">
export default { name: 'LocalDialog' }
</script>

<script setup lang="ts">
defineProps({ value: Boolean })
</script>

<template>
  <motion-dialog v-if="value" class="local-dialog">
    <slot />
  </motion-dialog>
</template>
