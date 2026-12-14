<script setup lang="ts">
defineOptions({ name: 'MarkerContentB' })
defineProps({ message: String })
defineExpose({ marker: 'B' as const })
</script>

<template>
  <motion-div class="content content-b">
    <span class="msg">{{ message ?? 'B' }}</span>
  </motion-div>
</template>
