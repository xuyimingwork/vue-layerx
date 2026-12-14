<script lang="ts">
export default {
  name: 'InjectProbeContainer',
  model: { prop: 'value', event: 'input' },
}
</script>

<script setup lang="ts">
import { inject } from 'vue'
import { CONTAINER_INJECT_KEY } from './keys'

defineProps({ value: Boolean })
const probe = inject(CONTAINER_INJECT_KEY, 'missing')
</script>

<template>
  <motion-dialog v-if="value">
    <span class="container-inject">{{ probe }}</span>
    <slot />
    <slot name="footer" />
  </motion-dialog>
</template>
