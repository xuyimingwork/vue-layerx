<script setup lang="ts">
import { ElButton, ElTag } from 'element-plus'
import { defineLayer, LayerTemplate } from 'vue-layerx'
import { useI18n } from 'vue-i18n'
import messages from './messages'

const { t } = useI18n({ messages })

const emit = defineEmits<{
  ship: []
}>()

const layer = defineLayer(() => ({
  props: { title: t('orderTitle') },
  content: { closeOn: ['ship'] },
}))
</script>

<template>
  <p class="body">
    {{ t('orderGoods') }}
    <ElTag size="small" type="warning">{{ t('orderPending') }}</ElTag>
  </p>

  <!-- 只声明一次按钮，放在哪里由宿主决定 -->
  <LayerTemplate :to="layer" name="action">
    <ElButton type="primary" @click="emit('ship')">{{ t('shipOrder') }}</ElButton>
  </LayerTemplate>
</template>

<style scoped>
.body {
  margin: 0;
  font-size: 14px;
  color: var(--el-text-color-regular);
}
</style>
