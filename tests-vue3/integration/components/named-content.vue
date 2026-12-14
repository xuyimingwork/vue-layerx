<script setup lang="ts">
defineOptions({ name: 'NamedContent' })
defineProps({ message: String })
</script>

<template>
  <span class="named-content">{{ message }}</span>
</template>
