<script setup lang="ts">
import { ElButton, ElSpace } from 'element-plus'
import { createLayer } from 'vue-layerx'
import { ElDialog } from 'element-plus'
import Panel from './Panel.vue'

const useDialog = createLayer(ElDialog, {
  props: { width: '360px', appendToBody: true, title: 'createLayer 标题' },
})

const dialog = useDialog(Panel, {
  props: { note: 'useLayer note' },
  container: { props: { title: 'useLayer 标题' } },
})

function openDefault() {
  dialog.$open()
}

function openOverride() {
  dialog.open({
    props: { note: 'open note' },
    container: { props: { title: 'open 标题', width: '520px' } },
  })
}
</script>

<template>
  <ElSpace wrap>
    <ElButton type="primary" @click="openDefault">打开（create → define → use）</ElButton>
    <ElButton @click="openOverride">打开并 open 覆盖</ElButton>
  </ElSpace>
</template>
