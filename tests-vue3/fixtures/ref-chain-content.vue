<script setup lang="ts">
defineOptions({ name: 'RefChainContent' })
defineProps({ message: String })
defineExpose({ marker: 'content' })
</script>

<template>
  <span class="msg">{{ message }}</span>
</template>
