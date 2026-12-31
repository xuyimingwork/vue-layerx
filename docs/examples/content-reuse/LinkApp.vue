<script setup lang="ts">
import { ElButton, ElMessage } from 'element-plus'
import { createLayerLink } from 'vue-layerx'
import { useI18n } from 'vue-i18n'
import { useDialog } from './layers'
import messages from './messages'
import OrderPanel from './OrderPanel.vue'

const { t } = useI18n({ messages })

const { LinkContent, LinkSlot } = createLayerLink()
const dialog = useDialog(OrderPanel)

function onShip() {
  ElMessage.success(t('shipped'))
}

function openLayer() {
  dialog.open({ props: { onShip } })
}
</script>

<template>
  <section class="block">
    <p class="label">{{ t('sameOrderInline') }}</p>
    <div class="page">
      <header class="page-header">
        <span class="page-title">{{ t('orderTitle') }}</span>
        <div class="page-actions">
          <LinkSlot name="action" />
        </div>
      </header>
      <div class="page-body">
        <LinkContent :as="OrderPanel" @ship="onShip" />
      </div>
    </div>
  </section>

  <ElButton type="primary" @click="openLayer">{{ t('openSameInLayer') }}</ElButton>
</template>

<style scoped>
.block {
  margin-bottom: 16px;
  padding: 12px 14px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
}

.label {
  margin: 0 0 12px;
  font-size: 13px;
  font-weight: 500;
  color: var(--el-text-color-secondary);
}

.page {
  border: 1px solid var(--el-border-color);
  border-radius: 8px;
  overflow: hidden;
}

.page-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--el-border-color);
  background: var(--el-fill-color-lighter);
}

.page-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.page-body {
  padding: 12px;
}
</style>
