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
    closeOn: ['done'],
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

  <LayerTemplate :to="layer" name="actions">
    <ElButton
      type="primary"
      :loading="confirmOrderLoading"
      :disabled="queryOrderLoading || !order"
      @click="confirmOrder"
    >
      确认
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
