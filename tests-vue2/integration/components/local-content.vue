<script lang="ts">
export default { name: 'LocalContent' }
</script>

<script setup lang="ts">
defineProps({ message: String })
</script>

<template>
  <span class="local-content">{{ message ?? '' }}</span>
</template>
