<script setup lang="ts">
import { useDemoI18n } from '../../.vitepress/theme/demo-i18n'
import { ElButton } from 'element-plus'
import { LayerTemplate } from 'vue-layerx'
import { useDialog } from '../shared/layers'
import BodyContent from './BodyContent.vue'
import messages from './messages'

const { t } = useDemoI18n(messages)

const dialog = useDialog(BodyContent, {
  container: { props: { title: t('title') } },
})
</script>

<template>
  <div class="slot-demo">
    <p class="slot-demo__hint">
      {{ t('hint1') }}<code>LayerTemplate</code>{{ t('hint2') }}<code>container</code>{{ t('hint3') }}<code>#footer</code>{{ t('hint4') }}
    </p>
    <ElButton type="primary" @click="dialog.$open()">{{ t('openLayer') }}</ElButton>

    <LayerTemplate :to="dialog" container name="footer">
      <ElButton @click="dialog.close()">{{ t('close') }}</ElButton>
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
</style>
