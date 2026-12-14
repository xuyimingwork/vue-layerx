<script setup lang="ts">
defineOptions({ name: 'NamedDialog' })
defineProps({ modelValue: Boolean, title: String })
defineEmits(['update:modelValue'])
</script>

<template>
  <motion-dialog v-if="modelValue" class="named-dialog" :data-title="title">
    <slot />
  </motion-dialog>
</template>
