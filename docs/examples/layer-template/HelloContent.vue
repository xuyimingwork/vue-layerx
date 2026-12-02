<script setup lang="ts">
import { useDemoI18n } from '../../.vitepress/theme/demo-i18n'
import { ElButton } from 'element-plus'
import { defineLayer, LayerTemplate } from 'vue-layerx'
import messages from './messages'

const { t } = useDemoI18n(messages)

const emit = defineEmits<{
  ok: []
}>()

const layer = defineLayer({
  props: { title: t('title'), width: '420px' },
  content: { closeOn: ['ok'] },
})
</script>

<template>
  <p class="body">{{ t('body1') }}<code>LayerTemplate</code>{{ t('body2') }}<code>#footer</code>{{ t('body3') }}</p>

  <LayerTemplate :to="layer" name="footer">
    <ElButton type="primary" @click="emit('ok')">{{ t('confirm') }}</ElButton>
  </LayerTemplate>
</template>

<style scoped>
.body {
  margin: 0;
  font-size: 14px;
  line-height: 1.6;
  color: var(--el-text-color-regular);
}

.body code {
  padding: 1px 4px;
  border-radius: 3px;
  background: var(--el-fill-color-light);
  font-size: 12px;
}
</style>
