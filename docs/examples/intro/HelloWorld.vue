<script setup lang="ts">
import { useDemoI18n } from '../../.vitepress/theme/demo-i18n'
import messages from './messages'

defineProps<{
  id?: number
  mode?: string
}>()

const { t } = useDemoI18n(messages)
</script>

<template>
  <div class="hello">
    <p class="hello__id">
      {{ t('idLabel') }}<strong>{{ id ?? t('notPassed') }}</strong>
    </p>
    <p class="hello__mode">
      {{ t('modeName') }}<code>{{ mode ?? t('noDefault') }}</code>
    </p>
  </div>
</template>

<style scoped>
.hello {
  font-size: 14px;
  line-height: 1.6;
}

.hello__id {
  margin: 0 0 8px;
  font-size: 18px;
}

.hello__mode {
  margin: 0;
  color: var(--el-text-color-secondary);
}

.hello code {
  padding: 1px 6px;
  border-radius: 3px;
  background: var(--el-fill-color-light);
  font-size: 13px;
}
</style>
