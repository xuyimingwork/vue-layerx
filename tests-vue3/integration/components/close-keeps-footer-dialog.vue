<script setup lang="ts">
defineOptions({ name: 'CloseKeepsFooterDialog' })
defineProps({ modelValue: Boolean })
</script>

<template>
  <motion-dialog v-show="modelValue">
    <div class="dialog-body">
      <slot />
    </div>
    <div class="dialog-footer">
      <slot name="footer" />
    </div>
  </motion-dialog>
</template>
