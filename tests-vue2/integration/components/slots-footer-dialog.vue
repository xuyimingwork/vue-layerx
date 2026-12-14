<script lang="ts">
export default {
  name: 'SlotsFooterDialog',
  model: { prop: 'value', event: 'input' },
}
</script>

<script setup lang="ts">
defineProps({
  value: Boolean,
  title: String,
})
</script>

<template>
  <motion-dialog v-if="value" :data-title="title">
    <slot />
    <div v-if="$slots.footer" class="dialog-footer">
      <slot name="footer" />
    </div>
  </motion-dialog>
</template>
