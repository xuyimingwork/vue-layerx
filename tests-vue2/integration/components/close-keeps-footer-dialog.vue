<script lang="ts">
export default {
  name: 'CloseKeepsFooterDialog',
  model: { prop: 'value', event: 'input' },
}
</script>

<script setup lang="ts">
defineProps({ value: Boolean })
</script>

<template>
  <motion-dialog :style="{ display: value ? '' : 'none' }">
    <slot />
    <div class="dialog-footer">
      <slot name="footer" />
    </div>
  </motion-dialog>
</template>
