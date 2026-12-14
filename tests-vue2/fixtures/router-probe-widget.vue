<script setup lang="ts">
import { getCurrentInstance } from 'vue'

const proxy = getCurrentInstance()?.proxy as
  | { $router?: { currentRoute?: { path?: string } } }
  | undefined
const path = proxy?.$router?.currentRoute?.path ?? 'missing'
</script>

<template>
  <span class="template-router">{{ path }}</span>
</template>
