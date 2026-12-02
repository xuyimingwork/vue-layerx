<script setup lang="ts">
import { useDemoI18n } from '../../.vitepress/theme/demo-i18n'
import { ElButton, ElDialog } from 'element-plus'
import { createLayer } from 'vue-layerx'
import HelloWorld from './HelloWorld.vue'
import messages from './messages'

const { t } = useDemoI18n(messages)

const useDialog = createLayer(ElDialog)

const dialog = useDialog(HelloWorld)
</script>

<template>
  <ElButton type="primary" @click="dialog.$open()">{{ t('open') }}</ElButton>
</template>
