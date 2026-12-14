<script lang="ts">
export default {
  name: 'VisibleModelContainer',
  model: { prop: 'visible', event: 'update:visible' },
}
</script>

<script setup lang="ts">
defineProps({
  visible: Boolean,
  title: String,
})
const emit = defineEmits(['update:visible'])
</script>

<template>
  <motion-dialog v-if="visible" :data-title="title" data-model="visible">
    <slot />
    <button class="close-via-model" @click="emit('update:visible', false)">close</button>
  </motion-dialog>
</template>
