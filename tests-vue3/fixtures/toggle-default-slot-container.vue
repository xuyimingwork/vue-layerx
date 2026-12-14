<script setup lang="ts">
defineOptions({ name: 'ToggleDefaultSlotContainer' })
defineProps({
  modelValue: Boolean,
  showDefault: { type: Boolean, default: true },
})
defineEmits(['update:modelValue'])
</script>

<template>
  <motion-dialog v-if="modelValue" :data-show-default="String(showDefault)">
    <slot v-if="showDefault" />
    <slot name="footer" />
  </motion-dialog>
</template>
