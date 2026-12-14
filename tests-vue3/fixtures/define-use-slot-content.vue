<script setup lang="ts">
import { defineLayer } from 'vue-layerx'
import { slotSpan } from './slot-span'

defineOptions({ name: 'DefineUseSlotContent' })
defineProps({ message: String })

defineLayer({ slots: { footer: slotSpan('define-footer', 'define footer') } })
</script>

<template>
  <motion-div class="content">
    <span class="msg">{{ message }}</span>
    <slot name="extra" />
  </motion-div>
</template>
