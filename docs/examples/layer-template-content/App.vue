<script setup lang="ts">
import { ElButton } from 'element-plus'
import { LayerTemplate } from 'vue-layerx'
import { useDialog } from '../shared/layers'
import FormContent from './FormContent.vue'

const dialog = useDialog(FormContent, {
  container: { props: { title: '调用方 → 内容插槽' } },
  closeOn: ['ok'],
})
</script>

<template>
  <div class="slot-demo">
    <p class="slot-demo__hint">
      不加 <code>container</code> 时，<code>LayerTemplate</code> 投递给内容组件的
      <code>#extra</code> 插槽。
    </p>
    <ElButton type="primary" @click="dialog.$open()">打开弹层</ElButton>

    <LayerTemplate :to="dialog" name="extra">
      <span class="note">仅这次附带的说明</span>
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

.note {
  display: inline-block;
  margin-top: 8px;
  padding: 4px 8px;
  border-radius: 4px;
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  font-size: 13px;
}
</style>
