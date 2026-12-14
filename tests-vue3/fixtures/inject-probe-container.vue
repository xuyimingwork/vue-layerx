<script setup lang="ts">
import { inject } from 'vue'
import { ContainerInjectKey } from './keys'

defineOptions({ name: 'InjectProbeContainer' })
defineProps({ modelValue: Boolean })
defineEmits(['update:modelValue'])

const probe = inject(ContainerInjectKey, 'missing')
</script>

<template>
  <motion-dialog v-if="modelValue">
    <span class="container-inject">{{ probe }}</span>
    <slot />
    <slot name="footer" />
  </motion-dialog>
</template>
