<script setup lang="ts">
import { useDemoI18n } from '../../.vitepress/theme/demo-i18n'
import { ElButton, ElSpace } from 'element-plus'
import { defineLayer } from 'vue-layerx'
import messages from './messages'

const { t } = useDemoI18n(messages)

const props = defineProps<{
  mode?: 'create' | 'edit'
}>()

const emit = defineEmits<{
  ok: []
  cancel: []
}>()

const layer = defineLayer(() => ({
  props: {
    title: props.mode === 'edit' ? t('editUser') : t('createUser'),
    width: '420px',
  },
  content: {
    closeOn: ['cancel', { event: 'ok', when: 'always' }],
  },
}))
</script>

<template>
  <div class="panel">
    <p>{{ t('contentDesc') }}</p>
    <p class="mode">
      {{ t('modeLabel') }}<code>{{ mode ?? t('none') }}</code>
      ·
      {{ layer.exists ? t('inLayer') : t('standalone') }}
    </p>
    <ElSpace v-if="layer.exists" style="margin-top: 12px">
      <ElButton @click="emit('cancel')">{{ t('cancel') }}</ElButton>
      <ElButton type="primary" @click="emit('ok')">{{ t('confirm') }}</ElButton>
    </ElSpace>
  </div>
</template>

<style scoped>
.panel {
  padding: 12px 14px;
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
}

.panel p {
  margin: 0;
}

.mode {
  margin-top: 8px;
  color: var(--vp-c-text-2);
  font-size: 13px;
}

.mode code {
  padding: 1px 4px;
  border-radius: 3px;
  background: var(--vp-c-bg);
  font-size: 12px;
}
</style>
