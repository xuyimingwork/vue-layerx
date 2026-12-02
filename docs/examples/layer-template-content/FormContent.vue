<script setup lang="ts">
import { useDemoI18n } from '../../.vitepress/theme/demo-i18n'
import { ElButton } from 'element-plus'
import messages from './messages'

const { t } = useDemoI18n(messages)

const emit = defineEmits<{
  ok: []
}>()
</script>

<template>
  <div class="form">
    <p class="form__body">{{ t('body1') }}<code>extra</code>{{ t('body2') }}</p>
    <slot name="extra" />
    <div class="form__actions">
      <ElButton type="primary" @click="emit('ok')">{{ t('confirm') }}</ElButton>
    </div>
  </div>
</template>

<style scoped>
.form__body {
  margin: 0 0 4px;
  font-size: 14px;
  line-height: 1.6;
}

.form__body code {
  padding: 1px 4px;
  border-radius: 3px;
  background: var(--el-fill-color-light);
  font-size: 12px;
}

.form__actions {
  margin-top: 16px;
}
</style>
