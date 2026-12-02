<script setup lang="ts">
import { useDemoI18n } from '../../.vitepress/theme/demo-i18n'
import { ElButton, ElSpace } from 'element-plus'
import { useDialog } from './layers'
import Panel from './Panel.vue'
import messages from './messages'

const { t } = useDemoI18n(messages)

const dialog = useDialog(Panel)
</script>

<template>
  <div class="demo">
    <p class="label">{{ t('inlineLabel') }}</p>
    <Panel mode="edit" />

    <p class="label">{{ t('layerLabel') }}</p>
    <ElSpace wrap>
      <ElButton type="primary" @click="dialog.$open({ mode: 'create' })">
        {{ t('createPrefix') }}$open({ mode: 'create' })
      </ElButton>
      <ElButton type="primary" @click="dialog.$open({ mode: 'edit' })">
        {{ t('editPrefix') }}$open({ mode: 'edit' })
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
