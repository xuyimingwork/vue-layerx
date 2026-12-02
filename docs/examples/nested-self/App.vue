<script setup lang="ts">
import { ElButton, ElTag } from 'element-plus'
import { useDemoI18n } from '../../.vitepress/theme/demo-i18n'
import { useDialog } from '../shared/layers'
import messages from './messages'
import UserDetail from './UserDetail.vue'

const { t } = useDemoI18n(messages)

const pageDialog = useDialog(UserDetail)

function openAlice() {
  pageDialog.open({
    props: { userId: 'alice', depth: 1 },
  })
}
</script>

<template>
  <div class="nested">
    <ol class="nested__steps">
      <li>{{ t('step1Prefix') }}<strong>{{ t('step1Strong') }}</strong>{{ t('step1Suffix') }}</li>
      <li>{{ t('step2Prefix') }}<strong>{{ t('step2Strong') }}</strong>{{ t('step2Suffix') }}</li>
      <li>{{ t('step3') }}</li>
    </ol>

    <div class="nested__page">
      <div class="nested__page-head">
        <span>{{ t('inlineDetail') }}</span>
        <ElTag size="small" type="success" effect="plain">{{ t('notLayer') }}</ElTag>
      </div>
      <UserDetail user-id="alice" :depth="0" />
    </div>

    <ElButton type="primary" plain @click="openAlice">{{ t('openAliceLayer') }}</ElButton>
  </div>
</template>

<style scoped>
.nested__steps {
  margin: 0 0 16px;
  padding-left: 1.25rem;
  font-size: 13px;
  line-height: 1.7;
  color: var(--el-text-color-secondary);
}

.nested__page {
  margin-bottom: 16px;
  padding: 12px 14px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  background: var(--el-fill-color-blank);
}

.nested__page-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-secondary);
}
</style>
