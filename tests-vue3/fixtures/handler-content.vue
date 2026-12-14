<script setup lang="ts">
defineOptions({ name: 'HandlerContent' })
defineProps({ message: String })
const emit = defineEmits(['done'])
</script>

<template>
  <motion-div class="content">
    <span class="msg">{{ message }}</span>
    <button class="done" @click="emit('done')">done</button>
  </motion-div>
</template>
