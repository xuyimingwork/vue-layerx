<script setup lang="ts">
defineOptions({ name: 'ToggleDefaultSlotDrawerContainer' })
defineProps({
  modelValue: Boolean,
  showDefault: { type: Boolean, default: true },
  size: String,
})
defineEmits(['update:modelValue'])
</script>

<template>
  <motion-drawer
    v-if="modelValue"
    :data-show-default="String(showDefault)"
    :data-size="size"
  >
    <slot v-if="showDefault" />
  </motion-drawer>
</template>
