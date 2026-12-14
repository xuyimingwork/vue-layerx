<script setup lang="ts">
defineOptions({ name: 'SlotContent' })
defineProps({ message: String })
</script>

<template>
  <motion-div class="content">
    <span class="msg">{{ message }}</span>
    <slot name="footer" />
    <slot name="extra" />
  </motion-div>
</template>
