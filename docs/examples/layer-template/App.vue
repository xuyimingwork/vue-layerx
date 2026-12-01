<script setup lang="ts">
import { ElButton } from 'element-plus'
import { useDialog } from '../shared/layers'
import HelloContent from './HelloContent.vue'

const dialog = useDialog(HelloContent)
</script>

<template>
  <div class="slot-demo">
    <p class="slot-demo__hint">
      打开后看 Dialog 底部 footer：确定按钮在容器插槽里，不在内容正文根节点。
    </p>
    <ElButton type="primary" @click="dialog.open()">打开弹层</ElButton>
  </div>
</template>

<style scoped>
.slot-demo__hint {
  margin: 0 0 12px;
  font-size: 13px;
  line-height: 1.55;
  color: var(--el-text-color-secondary);
}
</style>
