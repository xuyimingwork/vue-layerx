<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { ElButton, ElDialog } from 'element-plus'
import { createLayer } from 'vue-layerx'
import HelloWorld from './HelloWorld.vue'
import messages from './messages'

const { t } = useI18n({ messages })

const useDialog = createLayer(ElDialog)

const dialog = useDialog(HelloWorld)
</script>

<template>
  <ElButton type="primary" @click="dialog.$open()">{{ t('open') }}</ElButton>
</template>
