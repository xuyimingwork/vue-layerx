<script lang="ts">
export default {
  name: 'Container',
  model: { prop: 'value', event: 'input' },
}
</script>

<script setup lang="ts">
defineProps({
  value: Boolean,
  title: String,
  width: String,
})
const emit = defineEmits(['input'])
</script>

<template>
  <motion-dialog v-if="value" :data-title="title" :data-width="width">
    <slot />
    <slot name="footer" />
    <button class="close-via-model" @click="emit('input', false)">close</button>
  </motion-dialog>
</template>
