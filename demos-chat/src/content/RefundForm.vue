<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  ElButton,
  ElDescriptions,
  ElDescriptionsItem,
  ElForm,
  ElFormItem,
  ElInput,
  ElInputNumber,
  ElMessage,
  ElTag,
} from 'element-plus'
import { useAsync, useAsyncData } from 'vue-asyncx'
import { defineLayer, LayerTemplate } from 'vue-layerx'
import {
  cancelRefundApi,
  completeRefundApi,
  getRefundApi,
  refundStatusLabel,
  submitRefundApi,
} from './api'

const props = withDefaults(
  defineProps<{
    orderId?: string
  }>(),
  { orderId: 'LX-20260317-008' },
)

const emit = defineEmits<{
  done: [payload: { orderId: string; amount: number; reason: string }]
}>()

const amount = ref(0)
const reason = ref('')

const { refund, queryRefund, queryRefundLoading } = useAsyncData(
  'refund',
  () => getRefundApi(props.orderId),
  {
    watch: () => props.orderId,
    immediate: true,
  },
)

watch(refund, (row) => {
  if (!row) return
  amount.value = row.amount ?? row.maxAmount
  reason.value = row.reason ?? ''
})

const layer = defineLayer(() => ({
  props: {
    title: refund.value ? `退款申请 · ${refund.value.orderId}` : '退款申请',
    width: '440px',
    direction: 'rtl',
    size: '420px',
  },
}))

const refundTagType = computed(() => {
  if (refund.value?.status === 'refunded') return 'success'
  if (refund.value?.status === 'submitted') return 'warning'
  return 'info'
})

const { submitRefund, submitRefundLoading } = useAsync('submitRefund', () => {
  if (!refund.value || refund.value.status !== 'none') return
  if (!reason.value.trim()) {
    ElMessage.warning('请填写退款原因')
    return
  }
  const payload = {
    orderId: refund.value.orderId,
    amount: amount.value,
    reason: reason.value.trim(),
  }
  return submitRefundApi(payload)
    .then(() => queryRefund())
    .then(() => {
      ElMessage.success(`退款申请已提交：¥${payload.amount}`)
      emit('done', payload)
    })
})

const { cancelRefund, cancelRefundLoading } = useAsync('cancelRefund', () => {
  if (!refund.value || refund.value.status !== 'submitted') return
  const orderId = refund.value.orderId
  return cancelRefundApi(orderId)
    .then(() => queryRefund())
    .then(() => {
      ElMessage.success('已撤销退款申请')
    })
})

const { completeRefund, completeRefundLoading } = useAsync('completeRefund', () => {
  if (!refund.value || refund.value.status !== 'submitted') return
  const orderId = refund.value.orderId
  return completeRefundApi(orderId)
    .then(() => queryRefund())
    .then(() => {
      ElMessage.success('退款已完成')
    })
})

const busy = computed(
  () =>
    queryRefundLoading.value ||
    submitRefundLoading.value ||
    cancelRefundLoading.value ||
    completeRefundLoading.value,
)
</script>

<template>
  <div v-loading="queryRefundLoading && !refund" class="refund-body">
    <template v-if="refund">
      <ElDescriptions :column="1" border size="small" class="refund-meta">
        <ElDescriptionsItem label="订单号">{{ refund.orderId }}</ElDescriptionsItem>
        <ElDescriptionsItem label="状态">
          <ElTag size="small" :type="refundTagType">
            {{ refundStatusLabel[refund.status] }}
          </ElTag>
        </ElDescriptionsItem>
      </ElDescriptions>

      <ElForm
        v-if="refund.status === 'none'"
        label-width="72px"
        @submit.prevent="submitRefund"
      >
        <ElFormItem label="金额">
          <ElInputNumber v-model="amount" :min="1" :max="refund.maxAmount" :precision="2" />
        </ElFormItem>
        <ElFormItem label="原因">
          <ElInput v-model="reason" type="textarea" :rows="3" placeholder="请填写退款原因" />
        </ElFormItem>
      </ElForm>

      <ElDescriptions v-else :column="1" border size="small">
        <ElDescriptionsItem label="退款金额">
          ¥{{ Number(refund.amount ?? 0).toFixed(2) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="原因">{{ refund.reason || '—' }}</ElDescriptionsItem>
      </ElDescriptions>
    </template>
  </div>

  <LayerTemplate v-if="refund?.status === 'none'" :to="layer" name="actions">
    <ElButton
      type="primary"
      :loading="submitRefundLoading"
      :disabled="busy"
      @click="submitRefund"
    >
      提交申请
    </ElButton>
  </LayerTemplate>

  <LayerTemplate v-if="refund?.status === 'submitted'" :to="layer" name="actions">
    <ElButton
      type="primary"
      :loading="completeRefundLoading"
      :disabled="busy"
      @click="completeRefund"
    >
      确认退款
    </ElButton>
    <ElButton
      plain
      :loading="cancelRefundLoading"
      :disabled="busy"
      @click="cancelRefund"
    >
      撤销申请
    </ElButton>
  </LayerTemplate>
</template>

<style scoped>
.refund-body {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 120px;
}

.refund-meta {
  margin-bottom: 0;
}
</style>
