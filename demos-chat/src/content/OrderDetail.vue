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
  cancelOrderApi,
  confirmOrderApi,
  getOrderApi,
  orderStatusLabel,
  orderStatusTagType,
  shipOrderApi,
} from './api'

const props = withDefaults(
  defineProps<{
    orderId?: string
  }>(),
  { orderId: 'LX-20260317-008' },
)

const emit = defineEmits<{
  done: [orderId: string]
}>()

const { order, queryOrder, queryOrderLoading } = useAsyncData(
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
}))

async function refreshAfterAction(message: string, orderId: string) {
  await queryOrder()
  ElMessage.success(message)
  emit('done', orderId)
}

const { confirmOrder, confirmOrderLoading } = useAsync('confirmOrder', () => {
  if (!order.value || order.value.status !== 'pending') return
  const orderId = order.value.orderId
  return confirmOrderApi(orderId).then(() =>
    refreshAfterAction(`订单 ${orderId} 已确认`, orderId),
  )
})

const { cancelOrder, cancelOrderLoading } = useAsync('cancelOrder', () => {
  if (!order.value || order.value.status !== 'pending') return
  const orderId = order.value.orderId
  return cancelOrderApi(orderId).then(() =>
    refreshAfterAction(`订单 ${orderId} 已取消`, orderId),
  )
})

const { shipOrder, shipOrderLoading } = useAsync('shipOrder', () => {
  if (!order.value || order.value.status !== 'confirmed') return
  const orderId = order.value.orderId
  return shipOrderApi(orderId).then(() =>
    refreshAfterAction(`订单 ${orderId} 已发货`, orderId),
  )
})

const busy = computed(
  () =>
    queryOrderLoading.value ||
    confirmOrderLoading.value ||
    cancelOrderLoading.value ||
    shipOrderLoading.value,
)
</script>

<template>
  <div v-loading="queryOrderLoading && !order" class="order-detail">
    <ElDescriptions v-if="order" :column="1" border size="small">
      <ElDescriptionsItem label="订单号">{{ order.orderId }}</ElDescriptionsItem>
      <ElDescriptionsItem label="状态">
        <ElTag size="small" :type="orderStatusTagType[order.status]">
          {{ orderStatusLabel[order.status] }}
        </ElTag>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="客户">{{ order.customer }}</ElDescriptionsItem>
      <ElDescriptionsItem label="金额">{{ order.amount }}</ElDescriptionsItem>
      <ElDescriptionsItem label="创建时间">{{ order.createdAt }}</ElDescriptionsItem>
    </ElDescriptions>
  </div>

  <LayerTemplate v-if="order?.status === 'pending'" :to="layer" name="actions">
    <ElButton
      type="primary"
      :loading="confirmOrderLoading"
      :disabled="busy"
      @click="confirmOrder"
    >
      确认订单
    </ElButton>
    <ElButton
      type="danger"
      plain
      :loading="cancelOrderLoading"
      :disabled="busy"
      @click="cancelOrder"
    >
      取消订单
    </ElButton>
  </LayerTemplate>

  <LayerTemplate v-if="order?.status === 'confirmed'" :to="layer" name="actions">
    <ElButton
      type="primary"
      :loading="shipOrderLoading"
      :disabled="busy"
      @click="shipOrder"
    >
      发货
    </ElButton>
  </LayerTemplate>
</template>

<style scoped>
.order-detail {
  position: relative;
  min-width: 0;
  min-height: 120px;
}
</style>
