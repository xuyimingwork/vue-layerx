<script setup lang="ts">
import { useDemoI18n } from '../../.vitepress/theme/demo-i18n'
import messages from './messages'

const { t } = useDemoI18n(messages)
</script>

<template>
  <p class="body">{{ t('body1') }}<code>LayerTemplate container</code>{{ t('body2') }}</p>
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
