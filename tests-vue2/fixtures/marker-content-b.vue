<script lang="ts">
export default { name: 'MarkerContentB' }
</script>

<script setup lang="ts">
defineProps({ message: String })
defineExpose({ marker: 'B' as const })
</script>

<template>
  <motion-div class="content content-b">
    <span class="msg">{{ message ?? 'B' }}</span>
  </motion-div>
</template>
