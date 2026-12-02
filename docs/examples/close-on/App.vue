<script setup lang="ts">
import { ref } from 'vue'
import { useDemoI18n } from '../../.vitepress/theme/demo-i18n'
import { ElButton, ElSpace, ElTag } from 'element-plus'
import { useDialog } from '../shared/layers'
import UserForm from './UserForm.vue'
import messages from './messages'

const { t } = useDemoI18n(messages)

const lastEvent = ref(t('noAction'))

const dialog = useDialog(UserForm, {
  props: {
    onOk: (valid: boolean) => {
      if (valid === true) {
        lastEvent.value = t('okTrueClosed')
      } else {
        lastEvent.value = t('okFalseNotClosed')
      }
    },
    onCancel: () => {
      lastEvent.value = t('cancelClosed')
    },
  },
  container: {
    props: { title: t('dialogTitle') },
  },
  closeOn: [
    'cancel',
    {
      event: 'ok',
      when: (valid: boolean) => valid === true,
    },
  ],
})

function open() {
  dialog.$open()
  lastEvent.value = t('openedHint')
}

function manualClose() {
  dialog.close()
  lastEvent.value = t('manualClosed')
}
</script>

<template>
  <div class="close-on">
    <ElSpace wrap>
      <ElButton type="primary" @click="open">{{ t('openLayer') }}</ElButton>
      <ElButton @click="manualClose">{{ t('externalClose') }}</ElButton>
    </ElSpace>
    <p class="close-on__last">
      {{ t('lastEvent') }}
      <ElTag size="small" type="info">{{ lastEvent }}</ElTag>
    </p>
  </div>
</template>

<style scoped>
.close-on__last {
  margin: 12px 0 0;
  font-size: 13px;
  color: var(--el-text-color-regular);
}
</style>
