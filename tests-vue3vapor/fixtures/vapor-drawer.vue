<script setup vapor>
const props = defineProps({
  open: Boolean,
  title: { type: String, default: '' },
  badge: { type: String, default: '' },
})

const emit = defineEmits(['update:open'])
</script>

<template>
  <div v-if="props.open" class="vapor-drawer" :data-title="props.title" :data-badge="props.badge">
    <header class="vc-header">
      <slot name="header" :title="props.title" :close="() => emit('update:open', false)" />
    </header>
    <div class="vc-body">
      <slot />
    </div>
    <footer class="vc-footer">
      <slot name="footer" />
    </footer>
    <button class="vc-close" @click="emit('update:open', false)">close</button>
  </div>
</template>
