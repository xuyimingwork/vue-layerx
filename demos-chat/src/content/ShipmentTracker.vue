<script setup lang="ts">
import { ElButton, ElMessage, ElStep, ElSteps, ElTag } from 'element-plus'
import { useAsync, useAsyncData } from 'vue-asyncx'
import { defineLayer, LayerTemplate } from 'vue-layerx'
import { getShipmentApi, subscribeShipmentApi } from './api'

const props = withDefaults(
  defineProps<{
    trackingNo?: string
  }>(),
  { trackingNo: 'SF1429983765' },
)

const emit = defineEmits<{
  done: [trackingNo: string]
  cancel: []
}>()

const { shipment, queryShipmentLoading } = useAsyncData(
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
  content: {
    closeOn: ['done', 'cancel'],
  },
}))

const { subscribeShipment, subscribeShipmentLoading } = useAsync('subscribeShipment', () => {
  if (!shipment.value) return
  const trackingNo = shipment.value.trackingNo
  return subscribeShipmentApi(trackingNo).then(() => {
    ElMessage.success(`已订阅物流更新：${trackingNo}`)
    emit('done', trackingNo)
  })
})

function cancel() {
  emit('cancel')
}
</script>

<template>
  <div v-loading="queryShipmentLoading && !shipment" class="shipment">
    <template v-if="shipment">
      <div class="shipment__meta">
        <ElTag size="small" type="info">{{ shipment.carrier }}</ElTag>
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

  <LayerTemplate :to="layer" name="footer" visible-outside>
    <div :class="['shipment-footer', { 'shipment-footer--inline': !layer.exists }]">
      <ElButton
        type="primary"
        :loading="subscribeShipmentLoading"
        :disabled="queryShipmentLoading || !shipment"
        @click="subscribeShipment"
      >
        订阅更新
      </ElButton>
      <ElButton v-if="layer.exists" @click="cancel">关闭</ElButton>
    </div>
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

.shipment-footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  width: 100%;
}

.shipment-footer--inline {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--el-border-color-lighter);
}
</style>
