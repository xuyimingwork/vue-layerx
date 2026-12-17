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
import { confirmOrderApi, getOrderApi } from './api'

const props = withDefaults(
  defineProps<{
    orderId?: string
  }>(),
  { orderId: 'LX-20260317-008' },
)

const emit = defineEmits<{
  done: [orderId: string]
  cancel: []
}>()

const { order, queryOrderLoading } = useAsyncData(
  'order',
  () => getOrderApi(props.orderId),
  {
    watch: () => props.orderId,
    immediate: true,
  },
)

const layer = defineLayer(() => ({
  props: {
    title: order.value ? `订单详情 · ${order.value.orderId}` : '订单详情',
    width: '480px',
    direction: 'rtl',
    size: '420px',
  },
  content: {
    closeOn: ['done', 'cancel'],
  },
}))

const { confirmOrder, confirmOrderLoading } = useAsync('confirmOrder', () => {
  if (!order.value) return
  const orderId = order.value.orderId
  return confirmOrderApi(orderId).then(() => {
    ElMessage.success(`订单 ${orderId} 已确认`)
    emit('done', orderId)
  })
})

function cancel() {
  emit('cancel')
}
</script>

<template>
  <div v-loading="queryOrderLoading && !order" class="order-detail">
    <ElDescriptions v-if="order" :column="1" border size="small">
      <ElDescriptionsItem label="订单号">{{ order.orderId }}</ElDescriptionsItem>
      <ElDescriptionsItem label="状态">
        <ElTag size="small" type="warning">{{ order.status }}</ElTag>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="客户">{{ order.customer }}</ElDescriptionsItem>
      <ElDescriptionsItem label="金额">{{ order.amount }}</ElDescriptionsItem>
      <ElDescriptionsItem label="创建时间">{{ order.createdAt }}</ElDescriptionsItem>
    </ElDescriptions>
  </div>

  <LayerTemplate :to="layer" name="footer" visible-outside>
    <div :class="['order-footer', { 'order-footer--inline': !layer.exists }]">
      <ElButton
        type="primary"
        :loading="confirmOrderLoading"
        :disabled="queryOrderLoading || !order"
        @click="confirmOrder"
      >
        确认
      </ElButton>
      <ElButton v-if="layer.exists" @click="cancel">关闭</ElButton>
    </div>
  </LayerTemplate>
</template>

<style scoped>
.order-detail {
  position: relative;
  min-width: 0;
  min-height: 120px;
}

.order-footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  width: 100%;
}

.order-footer--inline {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--el-border-color-lighter);
}
</style>
