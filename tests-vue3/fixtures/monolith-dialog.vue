<script setup lang="ts">
defineOptions({ name: 'MonolithDialog' })
defineProps({
  modelValue: Boolean,
  title: String,
  width: String,
  mode: String,
})
const emit = defineEmits(['update:modelValue', 'success'])
</script>

<template>
  <motion-monolith v-if="modelValue" :data-title="title" :data-width="width" :data-mode="mode">
    <slot />
    <button class="success" @click="emit('success')">ok</button>
    <button class="close-via-model" @click="emit('update:modelValue', false)">close</button>
  </motion-monolith>
</template>
