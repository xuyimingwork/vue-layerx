<script setup lang="ts">
defineOptions({ name: 'CloneMergeContent' })
defineProps({ message: String, mode: String })
const emit = defineEmits(['done'])
</script>

<template>
  <motion-div class="content">
    <span class="msg">{{ message }}</span>
    <span class="mode">{{ mode }}</span>
    <button class="done" @click="emit('done')">done</button>
  </motion-div>
</template>
