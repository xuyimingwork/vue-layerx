<script setup vapor>
import { inject, onUnmounted } from 'vue'
import { VaporUnmountKey } from './keys'

defineOptions({ name: 'VaporContainer' })

const props = defineProps({
  modelValue: Boolean,
  title: { type: String, default: '' },
  badge: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue'])

const onUnmountSpy = inject(VaporUnmountKey, null)
onUnmounted(() => onUnmountSpy?.())
</script>

<template>
  <div v-if="props.modelValue" class="vapor-container" :data-title="props.title" :data-badge="props.badge">
    <header class="vc-header">
      <slot name="header" :title="props.title" :close="() => emit('update:modelValue', false)" />
    </header>
    <div class="vc-body">
      <slot />
    </div>
    <footer class="vc-footer">
      <slot name="footer" />
    </footer>
    <button class="vc-close" @click="emit('update:modelValue', false)">close</button>
  </div>
</template>
