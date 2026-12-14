<script setup lang="ts">
defineOptions({ name: 'FooterContainer' })
defineProps({ modelValue: Boolean })
defineEmits(['update:modelValue'])
</script>

<template>
  <motion-dialog v-if="modelValue">
    <slot />
    <slot name="footer" />
  </motion-dialog>
</template>
