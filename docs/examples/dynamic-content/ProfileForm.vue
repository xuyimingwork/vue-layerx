<script setup lang="ts">
import { useDemoI18n } from '../../.vitepress/theme/demo-i18n'
import { ElButton } from 'element-plus'
import { defineLayer, LayerTemplate } from 'vue-layerx'
import messages from './messages'

const { t } = useDemoI18n(messages)

const emit = defineEmits<{
  done: []
}>()

const layer = defineLayer({
  props: { title: t('profileTitle'), width: '420px' },
  content: { closeOn: ['done'] },
})
</script>

<template>
  <p class="body">{{ t('profileBody') }}</p>
  <LayerTemplate :to="layer" name="footer">
    <ElButton type="primary" @click="emit('done')">{{ t('done') }}</ElButton>
  </LayerTemplate>
</template>

<style scoped>
.body {
  margin: 0;
  font-size: 14px;
  line-height: 1.6;
  color: var(--el-text-color-regular);
}
</style>
