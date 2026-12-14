<script lang="ts">
import DeclaredAttrsDialog from './declared-attrs-dialog.vue'

export default {
  name: 'UndeclaredAttrsDialog',
  inheritAttrs: false,
  model: { prop: 'value', event: 'input' },
  components: { DeclaredAttrsDialog },
}
</script>

<script setup lang="ts">
defineProps({
  value: Boolean,
  title: String,
})
</script>

<template>
  <declared-attrs-dialog v-if="value" v-bind="$attrs" :data-title="title" v-on="$listeners">
    <slot />
  </declared-attrs-dialog>
</template>
