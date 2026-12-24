<script setup lang="ts">
import { computed, onDeactivated, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  ElButton,
  ElForm,
  ElFormItem,
  ElInput,
  ElOption,
  ElSelect,
  ElTable,
  ElTableColumn,
  ElTag,
} from 'element-plus'
import { useDialog, useDrawer } from '@/layers/layers'
import OrderDetail from './OrderDetail.vue'
import {
  formatAmount,
  orderStatusLabel,
  orderStatusTagType,
  orders,
  type Order,
  type OrderStatus,
} from './orders'

const router = useRouter()
const dialog = useDialog(OrderDetail)
const drawer = useDrawer(OrderDetail)

const keyword = ref('')
const status = ref<OrderStatus | ''>('')

const filteredOrders = computed(() => {
  const query = keyword.value.trim().toLowerCase()
  return orders.filter((order) => {
    const matchKeyword =
      !query ||
      order.orderNo.toLowerCase().includes(query) ||
      order.customer.toLowerCase().includes(query) ||
      order.product.toLowerCase().includes(query)
    const matchStatus = !status.value || order.status === status.value
    return matchKeyword && matchStatus
  })
})

function openPage(order: Order) {
  void router.push({ name: 'order-detail', params: { orderId: order.id } })
}

function openDialog(order: Order) {
  dialog.open({ props: { orderId: order.id } })
}

function openDrawer(order: Order) {
  drawer.open({ props: { orderId: order.id } })
}

onDeactivated(() => {
  dialog.close()
  drawer.close()
})
</script>

<template>
  <section class="order-list">
    <ElForm class="order-list__filters" inline @submit.prevent>
      <ElFormItem label="关键词">
        <ElInput
          v-model="keyword"
          clearable
          placeholder="订单号 / 客户 / 商品"
          style="width: 220px"
        />
      </ElFormItem>
      <ElFormItem label="状态">
        <ElSelect v-model="status" clearable placeholder="全部" style="width: 140px">
          <ElOption
            v-for="(label, value) in orderStatusLabel"
            :key="value"
            :label="label"
            :value="value"
          />
        </ElSelect>
      </ElFormItem>
    </ElForm>

    <ElTable :data="filteredOrders" stripe class="order-list__table">
      <ElTableColumn prop="orderNo" label="订单号" min-width="160" />
      <ElTableColumn prop="customer" label="客户" min-width="90" />
      <ElTableColumn prop="product" label="商品" min-width="140" />
      <ElTableColumn prop="quantity" label="数量" width="70" />
      <ElTableColumn label="金额" min-width="110">
        <template #default="{ row }">
          {{ formatAmount(row.amount) }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="状态" width="90">
        <template #default="{ row }">
          <ElTag
            :type="orderStatusTagType[row.status as OrderStatus]"
            size="small"
          >
            {{ orderStatusLabel[row.status as OrderStatus] }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" min-width="220">
        <template #default="{ row }">
          <ElButton link type="primary" @click="openPage(row)">详情页</ElButton>
          <ElButton link type="primary" @click="openDialog(row)">Dialog</ElButton>
          <ElButton link type="primary" @click="openDrawer(row)">Drawer</ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </section>
</template>

<style scoped>
.order-list {
  padding: 16px;
  overflow-x: auto;
  border: 1px solid var(--el-border-color);
  border-radius: 8px;
  background: var(--el-bg-color);
}

.order-list__filters {
  margin-bottom: 8px;
}

.order-list__table {
  width: 100%;
}
</style>
