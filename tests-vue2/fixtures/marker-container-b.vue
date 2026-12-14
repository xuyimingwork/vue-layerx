<script lang="ts">
export default {
  name: 'MarkerContainerB',
  model: { prop: 'value', event: 'input' },
}
</script>

<script setup lang="ts">
defineProps({ value: Boolean })
defineExpose({ marker: 'B' as const })
</script>

<template>
  <motion-dialog v-if="value" data-container="B">
    <slot />
    <slot name="footer" />
  </motion-dialog>
</template>
