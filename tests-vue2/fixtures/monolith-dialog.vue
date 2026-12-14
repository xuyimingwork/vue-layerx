<script lang="ts">
export default {
  name: 'MonolithDialog',
  model: { prop: 'value', event: 'input' },
}
</script>

<script setup lang="ts">
defineProps({
  value: Boolean,
  title: String,
  width: String,
  mode: String,
})
const emit = defineEmits(['input'])
</script>

<template>
  <motion-monolith v-if="value" :data-title="title" :data-width="width" :data-mode="mode">
    <slot />
    <button class="close-via-model" @click="emit('input', false)">close</button>
  </motion-monolith>
</template>
