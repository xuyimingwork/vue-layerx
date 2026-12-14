<script setup lang="ts">
import { computed } from 'vue'

defineOptions({ name: 'FlexibleModelContainer' })

const props = defineProps({
  modelValue: Boolean,
  open: Boolean,
  drawerOpen: Boolean,
  panelOpen: Boolean,
})
const emit = defineEmits(['update:modelValue', 'update:open', 'update:drawerOpen', 'update:panelOpen'])

const modelKey = computed(() => {
  if (props.open === true) return 'open'
  if (props.drawerOpen === true) return 'drawerOpen'
  if (props.panelOpen === true) return 'panelOpen'
  return 'modelValue'
})
const active = computed(() => props[modelKey.value] === true)

function close() {
  if (modelKey.value === 'open') emit('update:open', false)
  else if (modelKey.value === 'drawerOpen') emit('update:drawerOpen', false)
  else if (modelKey.value === 'panelOpen') emit('update:panelOpen', false)
  else emit('update:modelValue', false)
}
</script>

<template>
  <motion-dialog v-if="active" :data-model="modelKey">
    <slot />
    <button class="close-via-model" @click="close">close</button>
  </motion-dialog>
</template>
