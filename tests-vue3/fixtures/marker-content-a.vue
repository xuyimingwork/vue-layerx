<script setup lang="ts">
defineOptions({ name: 'MarkerContentA' })
defineProps({ message: String })
defineExpose({ marker: 'A' as const })
</script>

<template>
  <motion-div class="content content-a">
    <span class="msg">{{ message ?? 'A' }}</span>
  </motion-div>
</template>
