<script setup lang="ts">
defineOptions({ name: 'ModelContainer' })
defineProps({ modelValue: Boolean, title: String })
const emit = defineEmits(['update:modelValue'])
</script>

<template>
  <motion-dialog v-if="modelValue" :data-title="title">
    <slot />
    <button class="close-via-model" @click="emit('update:modelValue', false)">close</button>
    <button class="close-via-model-empty" @click="emit('update:modelValue')">close-empty</button>
  </motion-dialog>
</template>
