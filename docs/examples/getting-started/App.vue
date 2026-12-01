<script setup lang="ts">
import { ElButton, ElDialog } from 'element-plus'
import { createLayer } from 'vue-layerx'
import HelloWorld from './HelloWorld.vue'

const useDialog = createLayer(ElDialog)

const dialog = useDialog(HelloWorld)
</script>

<template>
  <ElButton type="primary" @click="dialog.$open()">打开</ElButton>
</template>
