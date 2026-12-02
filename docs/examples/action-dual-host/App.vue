<script setup lang="ts">
import { ElButton, ElMessage } from 'element-plus'
import { useDemoI18n } from '../../.vitepress/theme/demo-i18n'
import { useDialog } from '../shared/layers'
import messages from './messages'
import NotePanel from './NotePanel.vue'

const { t } = useDemoI18n(messages)

const dialog = useDialog(NotePanel)

function onPreview(text: string) {
  ElMessage.info(`${t('previewPrefix')}${text.slice(0, 24)}${text.length > 24 ? '…' : ''}`)
}

function onSave(text: string) {
  ElMessage.success(`${t('savedPrefix')}${text.slice(0, 24)}${text.length > 24 ? '…' : ''}`)
}

function openLayer() {
  dialog.open({
    props: {
      title: t('layerEditTitle'),
      onPreview,
      onSave,
    },
  })
}
</script>

<template>
  <section class="block">
    <p class="label">{{ t('sameNoteInline') }}</p>
    <NotePanel :title="t('inlineEditTitle')" @preview="onPreview" @save="onSave" />
  </section>

  <ElButton type="primary" @click="openLayer">{{ t('openSameInLayer') }}</ElButton>
</template>

<style scoped>
.block {
  margin-bottom: 16px;
  padding: 12px 14px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
}

.label {
  margin: 0 0 12px;
  font-size: 13px;
  font-weight: 500;
  color: var(--el-text-color-secondary);
}
</style>
