<script lang="ts">
export default {
  name: 'HiddenKeepsDefaultSlot',
  model: { prop: 'value', event: 'input' },
}
</script>

<script setup lang="ts">
defineProps({ value: Boolean })
const emit = defineEmits(['input'])
</script>

<template>
  <motion-dialog :data-open="String(!!value)" :style="{ display: value ? undefined : 'none' }">
    <slot />
    <slot name="footer" />
    <button class="close-via-model" @click="emit('input', false)">close</button>
  </motion-dialog>
</template>
