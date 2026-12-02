<script setup lang="ts">
import { ElButton, ElMessage } from 'element-plus'
import { useDemoI18n } from '../../.vitepress/theme/demo-i18n'
import { useDialog } from '../shared/layers'
import messages from './messages'
import ReviewPanel from './ReviewPanel.vue'

const { t } = useDemoI18n(messages)

const dialog = useDialog(ReviewPanel)

function onApprove() {
  ElMessage.success(t('approved'))
}

function onReject() {
  ElMessage.warning(t('rejected'))
}

function onDefer() {
  ElMessage.info(t('deferred'))
}

function openLayer() {
  dialog.open({
    props: {
      name: '李四',
      onApprove,
      onReject,
      onDefer,
    },
  })
}
</script>

<template>
  <section class="block">
    <p class="label">{{ t('sameReviewInline') }}</p>
    <ReviewPanel
      name="张三"
      @approve="onApprove"
      @reject="onReject"
      @defer="onDefer"
    />
  </section>

  <ElButton type="primary" @click="openLayer">{{ t('openInLayerFooter') }}</ElButton>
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
