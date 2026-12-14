<script setup lang="ts">
defineOptions({ name: 'ModeContent' })
defineProps({ message: String, mode: String })
</script>

<template>
  <motion-div class="content">
    <span class="msg">{{ message }}</span>
    <span class="mode">{{ mode }}</span>
  </motion-div>
</template>
