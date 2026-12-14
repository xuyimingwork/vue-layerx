<script setup lang="ts">
defineOptions({ name: 'HiddenKeepsDefaultSlot' })

defineProps({ modelValue: Boolean })
const emit = defineEmits(['update:modelValue'])
</script>

<template>
  <motion-dialog
    :data-open="String(!!modelValue)"
    :style="{ display: modelValue ? undefined : 'none' }"
  >
    <slot />
    <slot name="footer" />
    <button class="close-via-model" @click="emit('update:modelValue', false)">close</button>
  </motion-dialog>
</template>
