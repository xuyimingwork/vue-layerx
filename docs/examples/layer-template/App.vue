<script setup lang="ts">
import { ElButton } from 'element-plus'
import { useDialog } from '../shared/layers'
import HelloContent from './HelloContent.vue'

const dialog = useDialog(HelloContent)
</script>

<template>
  <div class="slot-demo">
    <p class="slot-demo__hint">
      内容里 <code>:to="defineLayer()"</code>，把确定按钮投到容器
      <code>#footer</code>，不在内容根节点。
    </p>
    <ElButton type="primary" @click="dialog.$open()">打开弹层</ElButton>
  </div>
</template>

<style scoped>
.slot-demo__hint {
  margin: 0 0 12px;
  font-size: 13px;
  line-height: 1.55;
  color: var(--el-text-color-secondary);
}

.slot-demo__hint code {
  padding: 1px 4px;
  border-radius: 3px;
  background: var(--el-fill-color-light);
  font-size: 12px;
}
</style>
