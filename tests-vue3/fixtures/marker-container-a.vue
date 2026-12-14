<script setup lang="ts">
defineOptions({ name: 'MarkerContainerA' })
defineProps({ modelValue: Boolean })
defineEmits(['update:modelValue'])
defineExpose({ marker: 'A' as const })
</script>

<template>
  <motion-dialog v-if="modelValue" data-container="A">
    <slot />
    <slot name="footer" />
  </motion-dialog>
</template>
