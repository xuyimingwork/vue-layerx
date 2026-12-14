<script setup lang="ts">
defineOptions({ name: 'LocalContent' })
defineProps({ message: String })
</script>

<template>
  <span class="local-content">{{ message }}</span>
</template>
