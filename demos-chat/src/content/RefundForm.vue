<script setup lang="ts">
import { ref, watch } from 'vue'
import {
  ElButton,
  ElForm,
  ElFormItem,
  ElInput,
  ElInputNumber,
  ElMessage,
} from 'element-plus'
import { useAsync, useAsyncData } from 'vue-asyncx'
import { defineLayer, LayerTemplate } from 'vue-layerx'
import { getRefundSeedApi, submitRefundApi } from './api'

const props = withDefaults(
  defineProps<{
    orderId?: string
  }>(),
  { orderId: 'LX-20260317-008' },
)

const emit = defineEmits<{
  done: [payload: { orderId: string; amount: number; reason: string }]
  cancel: []
}>()

const amount = ref(0)
const reason = ref('')

const { refundSeed, queryRefundSeedLoading } = useAsyncData(
  'refundSeed',
  () => getRefundSeedApi(props.orderId),
  {
    watch: () => props.orderId,
    immediate: true,
  },
)

watch(refundSeed, (seed) => {
  if (seed) amount.value = seed.maxAmount
})

const layer = defineLayer(() => ({
  props: {
    title: refundSeed.value ? `退款申请 · ${refundSeed.value.orderId}` : '退款申请',
    width: '440px',
    direction: 'rtl',
    size: '420px',
  },
  content: {
    closeOn: ['done', 'cancel'],
  },
}))

const { submitRefund, submitRefundLoading } = useAsync('submitRefund', () => {
  if (!refundSeed.value || !reason.value.trim()) {
    if (!reason.value.trim()) ElMessage.warning('请填写退款原因')
    return
  }
  const payload = {
    orderId: refundSeed.value.orderId,
    amount: amount.value,
    reason: reason.value.trim(),
  }
  return submitRefundApi(payload).then(() => {
    ElMessage.success(`退款申请已提交：¥${payload.amount}`)
    emit('done', payload)
  })
})

function cancel() {
  emit('cancel')
}
</script>

<template>
  <div v-loading="queryRefundSeedLoading && !refundSeed" class="refund-body">
    <ElForm v-if="refundSeed" label-width="72px" @submit.prevent="submitRefund">
      <ElFormItem label="订单号">
        <span>{{ refundSeed.orderId }}</span>
      </ElFormItem>
      <ElFormItem label="金额">
        <ElInputNumber v-model="amount" :min="1" :max="refundSeed.maxAmount" :precision="2" />
      </ElFormItem>
      <ElFormItem label="原因">
        <ElInput v-model="reason" type="textarea" :rows="3" placeholder="请填写退款原因" />
      </ElFormItem>
    </ElForm>
  </div>

  <LayerTemplate :to="layer" name="footer" visible-outside>
    <div :class="['form-footer', { 'form-footer--inline': !layer.exists }]">
      <ElButton
        type="primary"
        :loading="submitRefundLoading"
        :disabled="queryRefundSeedLoading || !refundSeed"
        @click="submitRefund"
      >
        提交
      </ElButton>
      <ElButton v-if="layer.exists" @click="cancel">关闭</ElButton>
    </div>
  </LayerTemplate>
</template>

<style scoped>
.refund-body {
  position: relative;
  min-height: 120px;
}

.form-footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  width: 100%;
}

.form-footer--inline {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--el-border-color-lighter);
}
</style>
