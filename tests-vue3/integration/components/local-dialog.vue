<script setup lang="ts">
defineOptions({ name: 'LocalDialog' })
defineProps({ modelValue: Boolean })
defineEmits(['update:modelValue'])
</script>

<template>
  <motion-dialog v-if="modelValue" class="local-dialog">
    <slot />
  </motion-dialog>
</template>
