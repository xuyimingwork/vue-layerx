<script setup lang="ts">
import { useDemoI18n } from '../../.vitepress/theme/demo-i18n'
import { ElButton, ElSpace } from 'element-plus'
import messages from './messages'

const { t } = useDemoI18n(messages)

const emit = defineEmits<{
  ok: [valid: boolean]
  cancel: []
}>()
</script>

<template>
  <p style="margin: 0 0 12px">
    {{ t('formHint1') }}<code>true</code>{{ t('formHint2') }}<code>false</code>{{ t('formHint3')
    }}<code>closeOn.when</code>{{ t('formHint4') }}
  </p>
  <ElSpace>
    <ElButton @click="emit('cancel')">{{ t('cancel') }}</ElButton>
    <ElButton @click="emit('ok', false)">{{ t('invalidConfirm') }}</ElButton>
    <ElButton type="primary" @click="emit('ok', true)">{{ t('confirm') }}</ElButton>
  </ElSpace>
</template>
