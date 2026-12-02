<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { defineLayer } from 'vue-layerx'
import messages from './messages'

const { t } = useI18n({ messages })

defineProps<{
  note?: string
  id?: number
}>()

defineLayer({
  props: { title: t('defineTitle'), width: '420px' },
})
</script>

<template>
  <p style="margin: 0 0 6px">{{ t('contentNote') }}{{ note ?? t('empty') }}</p>
  <p style="margin: 0; color: var(--el-text-color-secondary); font-size: 13px">
    {{ t('contentId') }}{{ id ?? t('empty') }}
  </p>
</template>
