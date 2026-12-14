<script setup lang="ts">
defineOptions({ name: 'AltContent' })
defineProps({ message: String })
</script>

<template>
  <motion-div class="alt-content">{{ message }}</motion-div>
</template>
