<script setup lang="ts">
import { computed } from 'vue'
import { ElButton, ElMessage, ElStep, ElSteps, ElTag } from 'element-plus'
import { useAsync, useAsyncData } from 'vue-asyncx'
import { defineLayer, LayerTemplate } from 'vue-layerx'
import {
  getShipmentApi,
  refreshShipmentApi,
  shipmentStatusLabel,
  signShipmentApi,
} from './api'

const props = withDefaults(
  defineProps<{
    trackingNo?: string
  }>(),
  { trackingNo: 'SF1429983765' },
)

const emit = defineEmits<{
  done: [trackingNo: string]
}>()

const { shipment, queryShipment, queryShipmentLoading } = useAsyncData(
  'shipment',
  () => getShipmentApi(props.trackingNo),
  {
    watch: () => props.trackingNo,
    immediate: true,
  },
)

const layer = defineLayer(() => ({
  props: {
    title: shipment.value ? `物流 · ${shipment.value.trackingNo}` : '物流详情',
    width: '480px',
    direction: 'rtl',
    size: '420px',
  },
}))

const { refreshShipment, refreshShipmentLoading } = useAsync('refreshShipment', () => {
  if (!shipment.value || shipment.value.status !== 'delivering') return
  const trackingNo = shipment.value.trackingNo
  return refreshShipmentApi(trackingNo)
    .then(() => queryShipment())
    .then(() => {
      ElMessage.success(`已刷新物流：${trackingNo}`)
    })
})

const { signShipment, signShipmentLoading } = useAsync('signShipment', () => {
  if (!shipment.value || shipment.value.status !== 'delivering') return
  const trackingNo = shipment.value.trackingNo
  return signShipmentApi(trackingNo)
    .then(() => queryShipment())
    .then(() => {
      ElMessage.success(`运单 ${trackingNo} 已签收`)
      emit('done', trackingNo)
    })
})

const busy = computed(
  () =>
    queryShipmentLoading.value ||
    refreshShipmentLoading.value ||
    signShipmentLoading.value,
)
</script>

<template>
  <div v-loading="queryShipmentLoading && !shipment" class="shipment">
    <template v-if="shipment">
      <div class="shipment__meta">
        <ElTag size="small" type="info">{{ shipment.carrier }}</ElTag>
        <ElTag size="small" :type="shipment.status === 'signed' ? 'success' : 'warning'">
          {{ shipmentStatusLabel[shipment.status] }}
        </ElTag>
        <span class="shipment__no">{{ shipment.trackingNo }}</span>
      </div>
      <ElSteps :active="shipment.active" direction="vertical" finish-status="success">
        <ElStep
          v-for="(step, index) in shipment.steps"
          :key="index"
          :title="step.title"
          :description="`${step.time} · ${step.description}`"
        />
      </ElSteps>
    </template>
  </div>

  <LayerTemplate
    v-if="shipment?.status === 'delivering'"
    :to="layer"
    name="actions"
  >
    <ElButton
      :loading="refreshShipmentLoading"
      :disabled="busy"
      @click="refreshShipment"
    >
      刷新轨迹
    </ElButton>
    <ElButton
      type="primary"
      :loading="signShipmentLoading"
      :disabled="busy"
      @click="signShipment"
    >
      确认签收
    </ElButton>
  </LayerTemplate>
</template>

<style scoped>
.shipment {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-height: 140px;
}

.shipment__meta {
  display: flex;
  align-items: center;
  gap: 8px;
}

.shipment__no {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}
</style>
