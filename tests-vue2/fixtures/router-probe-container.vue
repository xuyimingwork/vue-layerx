<script lang="ts">
export default {
  name: 'RouterProbeContainer',
  model: { prop: 'value', event: 'input' },
}
</script>

<script setup lang="ts">
import { getCurrentInstance } from 'vue'

defineProps({ value: Boolean })

const proxy = getCurrentInstance()?.proxy as
  | { $router?: { currentRoute?: { path?: string } } }
  | undefined
const path = proxy?.$router?.currentRoute?.path ?? 'missing'
</script>

<template>
  <motion-dialog v-if="value">
    <span class="container-router">{{ path }}</span>
    <slot />
    <slot name="footer" />
  </motion-dialog>
</template>
