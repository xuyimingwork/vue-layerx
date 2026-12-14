<script setup lang="ts">
defineOptions({ name: 'MarkerContainerB' })
defineProps({ modelValue: Boolean })
defineEmits(['update:modelValue'])
defineExpose({ marker: 'B' as const })
</script>

<template>
  <motion-dialog v-if="modelValue" data-container="B">
    <slot />
    <slot name="footer" />
  </motion-dialog>
</template>
