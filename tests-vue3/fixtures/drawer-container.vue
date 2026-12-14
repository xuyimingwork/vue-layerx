<script setup lang="ts">
defineOptions({ name: 'DrawerContainer' })
defineProps({ modelValue: Boolean, size: String })
defineEmits(['update:modelValue'])
</script>

<template>
  <motion-drawer v-if="modelValue" :data-size="size">
    <slot />
  </motion-drawer>
</template>
