<script lang="ts">
export default {
  name: 'DeclaredAttrsDialog',
}
</script>

<script setup lang="ts">
defineProps({
  width: String,
  customClass: String,
})
const emit = defineEmits(['opened'])
</script>

<template>
  <motion-dialog :data-width="width" :data-custom-class="customClass">
    <slot />
    <button class="emit-opened" @click="emit('opened')">opened</button>
  </motion-dialog>
</template>
