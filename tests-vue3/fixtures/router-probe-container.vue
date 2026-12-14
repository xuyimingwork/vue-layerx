<script setup lang="ts">
import { getCurrentInstance } from 'vue'

defineOptions({ name: 'RouterProbeContainer' })
defineProps({ modelValue: Boolean })
defineEmits(['update:modelValue'])

const router = getCurrentInstance()?.appContext.config.globalProperties.$router as
  | { currentRoute?: { path?: string } }
  | undefined
const path = router?.currentRoute?.path ?? 'missing'
</script>

<template>
  <motion-dialog v-if="modelValue">
    <span class="container-router">{{ path }}</span>
    <slot />
    <slot name="footer" />
  </motion-dialog>
</template>
