<script setup lang="ts">
import {
  ElButton,
  ElDescriptions,
  ElDescriptionsItem,
  ElMessage,
  ElTag,
} from 'element-plus'
import { useAsync, useAsyncData } from 'vue-asyncx'
import { defineLayer, LayerTemplate } from 'vue-layerx'
import { decideApprovalApi, getApprovalApi } from './api'

const props = withDefaults(
  defineProps<{
    requestId?: string
  }>(),
  { requestId: 'AP-88421' },
)

const emit = defineEmits<{
  done: [payload: { requestId: string; action: 'approve' | 'reject' }]
  cancel: []
}>()

const { approval, queryApprovalLoading } = useAsyncData(
  'approval',
  () => getApprovalApi(props.requestId),
  {
    watch: () => props.requestId,
    immediate: true,
  },
)

const layer = defineLayer(() => ({
  props: {
    title: approval.value ? `审批 · ${approval.value.requestId}` : '审批详情',
    width: '460px',
    direction: 'rtl',
    size: '400px',
  },
  content: {
    closeOn: ['done', 'cancel'],
  },
}))

const { approveRequest, approveRequestLoading } = useAsync('approveRequest', () => {
  if (!approval.value) return
  const requestId = approval.value.requestId
  return decideApprovalApi(requestId, 'approve').then(() => {
    ElMessage.success('已同意')
    emit('done', { requestId, action: 'approve' })
  })
})

const { rejectRequest, rejectRequestLoading } = useAsync('rejectRequest', () => {
  if (!approval.value) return
  const requestId = approval.value.requestId
  return decideApprovalApi(requestId, 'reject').then(() => {
    ElMessage.success('已驳回')
    emit('done', { requestId, action: 'reject' })
  })
})

function cancel() {
  emit('cancel')
}
</script>

<template>
  <div v-loading="queryApprovalLoading && !approval" class="approval">
    <ElDescriptions v-if="approval" :column="1" border size="small">
      <ElDescriptionsItem label="单号">{{ approval.requestId }}</ElDescriptionsItem>
      <ElDescriptionsItem label="申请人">{{ approval.applicant }}</ElDescriptionsItem>
      <ElDescriptionsItem label="摘要">{{ approval.summary }}</ElDescriptionsItem>
      <ElDescriptionsItem label="金额">
        <ElTag size="small" type="warning">{{ approval.amount }}</ElTag>
      </ElDescriptionsItem>
    </ElDescriptions>
  </div>

  <LayerTemplate :to="layer" name="footer" visible-outside>
    <div :class="['approval-footer', { 'approval-footer--inline': !layer.exists }]">
      <ElButton
        type="primary"
        :loading="approveRequestLoading"
        :disabled="queryApprovalLoading || !approval"
        @click="approveRequest"
      >
        同意
      </ElButton>
      <ElButton
        type="danger"
        plain
        :loading="rejectRequestLoading"
        :disabled="queryApprovalLoading || !approval"
        @click="rejectRequest"
      >
        驳回
      </ElButton>
      <ElButton v-if="layer.exists" @click="cancel">关闭</ElButton>
    </div>
  </LayerTemplate>
</template>

<style scoped>
.approval {
  position: relative;
  min-width: 0;
  min-height: 120px;
}

.approval-footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  width: 100%;
}

.approval-footer--inline {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--el-border-color-lighter);
}
</style>
