<script setup lang="ts">
import { useDemoI18n } from '../../.vitepress/theme/demo-i18n'
import { ElButton } from 'element-plus'
import { LayerTemplate } from 'vue-layerx'
import { useDialog } from '../shared/layers'
import FormContent from './FormContent.vue'
import messages from './messages'

const { t } = useDemoI18n(messages)

const dialog = useDialog(FormContent, {
  container: { props: { title: t('title') } },
  closeOn: ['ok'],
})
</script>

<template>
  <div class="slot-demo">
    <p class="slot-demo__hint">
      {{ t('hint1') }}<code>container</code>{{ t('hint2') }}<code>LayerTemplate</code>{{ t('hint3') }}<code>#extra</code>{{ t('hint4') }}
    </p>
    <ElButton type="primary" @click="dialog.$open()">{{ t('openLayer') }}</ElButton>

    <LayerTemplate :to="dialog" name="extra">
      <span class="note">{{ t('extraNote') }}</span>
    </LayerTemplate>
  </div>
</template>

<style scoped>
.slot-demo__hint {
  margin: 0 0 12px;
  font-size: 13px;
  line-height: 1.55;
  color: var(--el-text-color-secondary);
}

.slot-demo__hint code {
  padding: 1px 4px;
  border-radius: 3px;
  background: var(--el-fill-color-light);
  font-size: 12px;
}

.note {
  display: inline-block;
  margin-top: 8px;
  padding: 4px 8px;
  border-radius: 4px;
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  font-size: 13px;
}
</style>
