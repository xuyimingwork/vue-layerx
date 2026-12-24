<script setup lang="ts">
import { computed } from 'vue'
import {
  ElButton,
  ElDescriptions,
  ElDescriptionsItem,
  ElMessage,
  ElTag,
} from 'element-plus'
import { useAsync } from 'vue-asyncx'
import { defineLayer, LayerTemplate } from 'vue-layerx'
import {
  cancelOrder,
  formatAmount,
  getOrder,
  orderStatusLabel,
  orderStatusTagType,
  payOrder,
} from './orders'

const props = defineProps<{
  orderId: string
}>()

const emit = defineEmits<{
  updated: [orderId: string]
}>()

const order = computed(() => getOrder(props.orderId))

const layer = defineLayer(() => ({
  props: {
    title: order.value ? `${order.value.orderNo} · 订单详情` : '订单详情',
    width: '560px',
    direction: 'rtl',
    size: '460px',
  },
  content: { closeOn: ['updated'] },
}))

const { pay, payLoading } = useAsync('pay', () => {
  if (!order.value) return
  const id = order.value.id
  const orderNo = order.value.orderNo
  return payOrder(id).then(() => {
    ElMessage.success(`订单 ${orderNo} 已支付`)
    emit('updated', id)
  })
})

const { cancel, cancelLoading } = useAsync('cancel', () => {
  if (!order.value) return
  const id = order.value.id
  const orderNo = order.value.orderNo
  return cancelOrder(id).then(() => {
    ElMessage.success(`订单 ${orderNo} 已取消`)
    emit('updated', id)
  })
})
</script>

<template>
  <div class="order-detail">
    <ElDescriptions v-if="order" :column="1" border>
      <ElDescriptionsItem label="订单号">{{ order.orderNo }}</ElDescriptionsItem>
      <ElDescriptionsItem label="客户">{{ order.customer }}</ElDescriptionsItem>
      <ElDescriptionsItem label="商品">{{ order.product }}</ElDescriptionsItem>
      <ElDescriptionsItem label="数量">{{ order.quantity }}</ElDescriptionsItem>
      <ElDescriptionsItem label="金额">
        {{ formatAmount(order.amount) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="状态">
        <ElTag :type="orderStatusTagType[order.status]" size="small">
          {{ orderStatusLabel[order.status] }}
        </ElTag>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="下单时间">
        {{ order.createdAt }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="收货地址">{{ order.address }}</ElDescriptionsItem>
    </ElDescriptions>
    <p v-else class="order-detail__empty">未找到该订单。</p>
  </div>

  <LayerTemplate :to="layer" name="actions">
    <ElButton
      type="primary"
      :loading="payLoading"
      :disabled="!order || order.status !== 'pending' || cancelLoading"
      @click="pay"
    >
      确认收款
    </ElButton>
    <ElButton
      type="danger"
      plain
      :loading="cancelLoading"
      :disabled="!order || order.status !== 'pending' || payLoading"
      @click="cancel"
    >
      取消订单
    </ElButton>
  </LayerTemplate>
</template>

<style scoped>
.order-detail {
  min-height: 160px;
}

.order-detail__empty {
  margin: 0;
  color: var(--el-text-color-secondary);
}
</style>
