<script lang="ts">
export default {
  name: 'DrawerContainer',
  model: { prop: 'value', event: 'input' },
}
</script>

<script setup lang="ts">
defineProps({
  value: Boolean,
  size: String,
})
</script>

<template>
  <motion-drawer v-if="value" :data-size="size">
    <slot />
  </motion-drawer>
</template>
