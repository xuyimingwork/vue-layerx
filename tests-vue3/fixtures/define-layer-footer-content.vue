<script setup lang="ts">
import { defineLayer, LayerTemplate } from 'vue-layerx'

defineOptions({ name: 'DefineLayerFooterContent' })
defineProps({ message: String })
const emit = defineEmits(['done', 'cancel'])

const layer = defineLayer({
  props: { title: 'FromLayer', width: '600px' },
})
</script>

<template>
  <motion-div class="content">
    <span class="msg">{{ message }}</span>
    <LayerTemplate :to="layer" name="footer">
      <button class="footer-btn">footer</button>
    </LayerTemplate>
    <button class="done" @click="emit('done')">done</button>
    <button class="cancel" @click="emit('cancel')">cancel</button>
  </motion-div>
</template>
