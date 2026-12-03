<script setup vapor>
import { inject } from 'vue'
import { AncestorKey, HostKey } from './keys'

const props = defineProps({ modelValue: Boolean })
const emit = defineEmits(['update:modelValue'])

const ancestorVal = inject(AncestorKey, 'missing')
const hostVal = inject(HostKey, 'missing')
</script>

<template>
  <div v-if="props.modelValue" class="vapor-inject-container">
    <span class="vic-val">{{ ancestorVal }}|{{ hostVal }}</span>
    <div class="vic-body">
      <slot />
    </div>
  </div>
</template>
