<script setup lang="ts">
import { getCurrentInstance } from 'vue'

defineOptions({ name: 'RouterProbeWidget' })

const router = getCurrentInstance()?.appContext.config.globalProperties.$router as
  | { currentRoute?: { path?: string } }
  | undefined
const path = router?.currentRoute?.path ?? 'missing'
</script>

<template>
  <span class="template-router">{{ path }}</span>
</template>
