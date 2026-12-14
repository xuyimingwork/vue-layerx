<script setup lang="ts">
defineOptions({ name: 'Content' })
defineProps({ message: String })
const emit = defineEmits(['done', 'cancel'])
</script>

<template>
  <motion-div class="content">
    <span class="msg">{{ message }}</span>
    <button class="done" @click="emit('done')">done</button>
    <button class="cancel" @click="emit('cancel')">cancel</button>
  </motion-div>
</template>
