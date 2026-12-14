<script setup lang="ts">
import { inject } from 'vue'
import { TEMPLATE_INJECT_KEY } from './keys'

const probe = inject(TEMPLATE_INJECT_KEY, 'missing')
</script>

<template>
  <span class="template-inject">{{ probe }}</span>
</template>
