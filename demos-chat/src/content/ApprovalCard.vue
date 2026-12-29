<script setup lang="ts">
import { computed } from 'vue'
import {
  ElButton,
  ElDescriptions,
  ElDescriptionsItem,
  ElMessage,
  ElTag,
} from 'element-plus'
import { useAsync, useAsyncData } from 'vue-asyncx'
import { defineLayer, LayerTemplate } from 'vue-layerx'
import {
  approvalStatusLabel,
  approvalStatusTagType,
  decideApprovalApi,
  getApprovalApi,
} from './api'

const props = withDefaults(
  defineProps<{
    requestId?: string
  }>(),
  { requestId: 'AP-88421' },
)

const emit = defineEmits<{
  done: [payload: { requestId: string; action: 'approve' | 'reject' }]
}>()

const { approval, queryApproval, queryApprovalLoading } = useAsyncData(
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
}))

async function refreshAfterDecide(
  message: string,
  payload: { requestId: string; action: 'approve' | 'reject' },
) {
  await queryApproval()
  ElMessage.success(message)
  emit('done', payload)
}

const { approveRequest, approveRequestLoading } = useAsync('approveRequest', () => {
  if (!approval.value || approval.value.status !== 'pending') return
  const requestId = approval.value.requestId
  return decideApprovalApi(requestId, 'approve').then(() =>
    refreshAfterDecide('已同意', { requestId, action: 'approve' }),
  )
})

const { rejectRequest, rejectRequestLoading } = useAsync('rejectRequest', () => {
  if (!approval.value || approval.value.status !== 'pending') return
  const requestId = approval.value.requestId
  return decideApprovalApi(requestId, 'reject').then(() =>
    refreshAfterDecide('已驳回', { requestId, action: 'reject' }),
  )
})

const busy = computed(
  () =>
    queryApprovalLoading.value ||
    approveRequestLoading.value ||
    rejectRequestLoading.value,
)
</script>

<template>
  <div v-loading="queryApprovalLoading && !approval" class="approval">
    <ElDescriptions v-if="approval" :column="1" border size="small">
      <ElDescriptionsItem label="单号">{{ approval.requestId }}</ElDescriptionsItem>
      <ElDescriptionsItem label="状态">
        <ElTag size="small" :type="approvalStatusTagType[approval.status]">
          {{ approvalStatusLabel[approval.status] }}
        </ElTag>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="申请人">{{ approval.applicant }}</ElDescriptionsItem>
      <ElDescriptionsItem label="摘要">{{ approval.summary }}</ElDescriptionsItem>
      <ElDescriptionsItem label="金额">{{ approval.amount }}</ElDescriptionsItem>
    </ElDescriptions>
  </div>

  <LayerTemplate v-if="approval?.status === 'pending'" :to="layer" name="actions">
    <ElButton
      type="primary"
      :loading="approveRequestLoading"
      :disabled="busy"
      @click="approveRequest"
    >
      同意
    </ElButton>
    <ElButton
      type="danger"
      plain
      :loading="rejectRequestLoading"
      :disabled="busy"
      @click="rejectRequest"
    >
      驳回
    </ElButton>
  </LayerTemplate>
</template>

<style scoped>
.approval {
  position: relative;
  min-width: 0;
  min-height: 120px;
}
</style>
