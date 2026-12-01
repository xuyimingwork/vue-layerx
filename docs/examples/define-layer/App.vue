<script setup lang="ts">
import { ElButton, ElSpace } from 'element-plus'
import { useDialog } from './layers'
import Panel from './Panel.vue'

const dialog = useDialog(Panel)
</script>

<template>
  <div class="demo">
    <p class="label">同一 Panel · 页内（defineLayer 不生效，无弹层标题/closeOn）</p>
    <Panel mode="edit" />

    <p class="label">作为弹层打开（title 随 mode；关闭走内容内 closeOn）</p>
    <ElSpace wrap>
      <ElButton type="primary" @click="dialog.$open({ mode: 'create' })">
        新建 · $open({ mode: 'create' })
      </ElButton>
      <ElButton type="primary" @click="dialog.$open({ mode: 'edit' })">
        编辑 · $open({ mode: 'edit' })
      </ElButton>
    </ElSpace>
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.label {
  margin: 0;
  font-size: 13px;
  font-weight: 500;
  color: var(--el-text-color-secondary);
}
</style>
