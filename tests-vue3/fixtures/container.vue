<script setup lang="ts">
defineOptions({ name: 'Container' })
defineProps({ modelValue: Boolean, title: String, width: String })
defineEmits(['update:modelValue'])
</script>

<template>
  <motion-dialog v-if="modelValue" :data-title="title" :data-width="width">
    <slot />
    <slot name="footer" />
  </motion-dialog>
</template>
