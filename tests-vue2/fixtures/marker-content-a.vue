<script lang="ts">
export default { name: 'MarkerContentA' }
</script>

<script setup lang="ts">
defineProps({ message: String })
defineExpose({ marker: 'A' as const })
</script>

<template>
  <motion-div class="content content-a">
    <span class="msg">{{ message ?? 'A' }}</span>
  </motion-div>
</template>
