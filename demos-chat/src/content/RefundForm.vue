<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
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
  type FormInstance,
  type FormRules,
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

const formRef = ref<FormInstance>()
const form = reactive({ amount: 0, reason: '' })
const rules: FormRules<typeof form> = {
  reason: [{ required: true, whitespace: true, message: '请填写退款原因', trigger: 'blur' }],
}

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
  form.amount = row.amount ?? row.maxAmount
  form.reason = row.reason ?? ''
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

const { submitRefund, submitRefundLoading } = useAsync('submitRefund', async () => {
  if (!refund.value || refund.value.status !== 'none') return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  const payload = {
    orderId: refund.value.orderId,
    amount: form.amount,
    reason: form.reason.trim(),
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
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="72px"
        @submit.prevent="submitRefund"
      >
        <ElFormItem label="金额" prop="amount">
          <ElInputNumber v-model="form.amount" :min="1" :max="refund.maxAmount" :precision="2" />
        </ElFormItem>
        <ElFormItem label="原因" prop="reason">
          <ElInput v-model="form.reason" type="textarea" :rows="3" placeholder="请填写退款原因" />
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
