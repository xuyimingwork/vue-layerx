<script lang="ts">
export default {
  name: 'ToggleDefaultSlotContainer',
  model: { prop: 'value', event: 'input' },
}
</script>

<script setup lang="ts">
defineProps({
  value: Boolean,
  showDefault: { type: Boolean, default: true },
})
</script>

<template>
  <motion-dialog v-if="value" :data-show-default="String(showDefault)">
    <slot v-if="showDefault" />
    <slot name="footer" />
  </motion-dialog>
</template>
