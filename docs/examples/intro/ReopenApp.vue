<script setup lang="ts">
import { ref } from 'vue'
import { ElButton, ElSpace, ElTag } from 'element-plus'
import { createLayer } from 'vue-layerx'
import { ElDialog } from 'element-plus'
import HelloWorld from './HelloWorld.vue'

const useDialog = createLayer(ElDialog, {
  props: {
    width: '420px',
    appendToBody: true,
    destroyOnClose: true,
    title: '再次 $open 会整体替换',
  },
})

const dialog = useDialog(HelloWorld, {
  props: { mode: 'edit' },
})

const lastOpen = ref('尚未打开')

function openWithId() {
  dialog.$open({ id: 1 })
  lastOpen.value = '$open({ id: 1 })'
}

function reopenReplace() {
  dialog.$open({ mode: 'create' })
  lastOpen.value = `$open({ mode: 'create' }) · id 已丢`
}
</script>

<template>
  <div class="reopen">
    <p class="reopen__hint">
      先 <code>$open({ id: 1 })</code>，再在打开状态下
      <code>$open({ mode: 'create' })</code>——<code>id</code> 会被整份 open
      配置替换掉。
    </p>
    <ElSpace wrap>
      <ElButton type="primary" @click="openWithId">1. $open({ id: 1 })</ElButton>
      <ElButton @click="reopenReplace">2. 打开中再 $open({ mode: 'create' })</ElButton>
      <ElButton @click="dialog.close()">close()</ElButton>
    </ElSpace>
    <p class="reopen__last">
      最近调用：
      <ElTag size="small" type="info">{{ lastOpen }}</ElTag>
    </p>
  </div>
</template>

<style scoped>
.reopen__hint {
  margin: 0 0 12px;
  font-size: 13px;
  line-height: 1.55;
  color: var(--el-text-color-secondary);
}

.reopen__hint code {
  padding: 1px 4px;
  border-radius: 3px;
  background: var(--el-fill-color-light);
  font-size: 12px;
}

.reopen__last {
  margin: 12px 0 0;
  font-size: 13px;
  color: var(--el-text-color-regular);
}
</style>
