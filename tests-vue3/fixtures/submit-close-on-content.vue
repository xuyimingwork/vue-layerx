<script setup lang="ts">
import { defineLayer } from 'vue-layerx'

defineOptions({ name: 'SubmitCloseOnContent' })
defineProps({ message: String })
const emit = defineEmits(['submit', 'done', 'cancel'])

defineLayer({ content: { closeOn: ['submit'] } })
</script>

<template>
  <motion-div class="content">
    <span class="msg">{{ message }}</span>
    <button class="submit" @click="emit('submit')">submit</button>
    <button class="done" @click="emit('done')">done</button>
    <button class="cancel" @click="emit('cancel')">cancel</button>
  </motion-div>
</template>
