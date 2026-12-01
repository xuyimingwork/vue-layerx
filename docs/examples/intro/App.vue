<script setup lang="ts">
import { ref } from 'vue'
import { ElButton, ElOption, ElSelect, ElSpace, ElTag } from 'element-plus'
import { createLayer } from 'vue-layerx'
import { ElDialog } from 'element-plus'
import HelloWorld from './HelloWorld.vue'

const mode = ref<'create' | 'edit'>('edit')

const useDialog = createLayer(ElDialog, {
  props: {
    width: '420px',
    appendToBody: true,
    destroyOnClose: true,
    title: '基本用法',
  },
})

const dialog = useDialog(HelloWorld, () => ({
  props: { mode: mode.value },
}))

const lastOpen = ref('尚未打开')

function openDollar() {
  dialog.$open({ id: 1 })
  lastOpen.value = '$open({ id: 1 })'
}

function openProps() {
  dialog.open({ props: { id: 1 } })
  lastOpen.value = 'open({ props: { id: 1 } })'
}

function close() {
  dialog.close()
  lastOpen.value = 'close()'
}
</script>

<template>
  <div class="basic">
    <p class="basic__label">实例默认 mode（改完再打开才生效；open 是快照）</p>
    <ElSelect v-model="mode" style="width: 140px; margin-bottom: 12px">
      <ElOption label="edit" value="edit" />
      <ElOption label="create" value="create" />
    </ElSelect>

    <ElSpace wrap>
      <ElButton type="primary" @click="openDollar">$open({ id: 1 })</ElButton>
      <ElButton @click="openProps">open({ props: { id: 1 } })</ElButton>
      <ElButton @click="close">close()</ElButton>
    </ElSpace>

    <p class="basic__last">
      最近调用：
      <ElTag size="small" type="info">{{ lastOpen }}</ElTag>
    </p>
  </div>
</template>

<style scoped>
.basic__label {
  margin: 0 0 6px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.basic__last {
  margin: 12px 0 0;
  font-size: 13px;
  color: var(--el-text-color-regular);
}
</style>
