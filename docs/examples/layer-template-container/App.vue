<script setup lang="ts">
import { ElButton } from 'element-plus'
import { LayerTemplate } from 'vue-layerx'
import { useDialog } from '../shared/layers'
import BodyContent from './BodyContent.vue'

const dialog = useDialog(BodyContent, {
  container: { props: { title: '调用方 → 容器 footer' } },
})
</script>

<template>
  <div class="slot-demo">
    <p class="slot-demo__hint">
      调用方用 <code>LayerTemplate</code> 加 <code>container</code>，把关闭按钮投到 Dialog
      <code>#footer</code>。
    </p>
    <ElButton type="primary" @click="dialog.$open()">打开弹层</ElButton>

    <LayerTemplate :to="dialog" container name="footer">
      <ElButton @click="dialog.close()">关闭</ElButton>
    </LayerTemplate>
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
