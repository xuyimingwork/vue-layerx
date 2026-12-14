<script lang="ts">
export default {
  name: 'MarkerContainerA',
  model: { prop: 'value', event: 'input' },
}
</script>

<script setup lang="ts">
defineProps({ value: Boolean })
defineExpose({ marker: 'A' as const })
</script>

<template>
  <motion-dialog v-if="value" data-container="A">
    <slot />
    <slot name="footer" />
  </motion-dialog>
</template>
