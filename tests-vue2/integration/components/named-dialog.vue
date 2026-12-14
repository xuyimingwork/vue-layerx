<script lang="ts">
export default { name: 'NamedDialog' }
</script>

<script setup lang="ts">
defineProps({ value: Boolean, title: String })
</script>

<template>
  <motion-dialog v-if="value" class="named-dialog" :data-title="title">
    <slot />
  </motion-dialog>
</template>
