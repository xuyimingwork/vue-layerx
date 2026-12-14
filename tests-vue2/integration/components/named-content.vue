<script lang="ts">
export default { name: 'NamedContent' }
</script>

<script setup lang="ts">
defineProps({ message: String })
</script>

<template>
  <span class="named-content">{{ message ?? '' }}</span>
</template>
