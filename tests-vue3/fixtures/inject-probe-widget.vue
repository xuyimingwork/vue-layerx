<script setup lang="ts">
import { inject } from 'vue'
import { TemplateInjectKey } from './keys'

defineOptions({ name: 'InjectProbeWidget' })

const probe = inject(TemplateInjectKey, 'missing')
</script>

<template>
  <span class="template-inject">{{ probe }}</span>
</template>
