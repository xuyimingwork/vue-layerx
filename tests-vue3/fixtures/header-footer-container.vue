<script setup lang="ts">
defineOptions({ name: 'HeaderFooterContainer' })
defineProps({ modelValue: Boolean })
defineEmits(['update:modelValue'])
</script>

<template>
  <motion-dialog v-if="modelValue">
    <slot name="header" />
    <slot />
    <slot name="footer" />
  </motion-dialog>
</template>
