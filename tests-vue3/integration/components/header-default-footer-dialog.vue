<script setup lang="ts">
defineOptions({ name: 'HeaderDefaultFooterDialog' })
defineProps({ modelValue: Boolean })
defineEmits(['update:modelValue'])
</script>

<template>
  <motion-dialog v-if="modelValue">
    <slot />
    <slot name="header" />
    <slot name="footer" />
  </motion-dialog>
</template>
