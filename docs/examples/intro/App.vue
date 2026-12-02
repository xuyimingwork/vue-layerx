<script setup lang="ts">
import { ref } from 'vue'
import { useDemoI18n } from '../../.vitepress/theme/demo-i18n'
import { ElButton, ElOption, ElSelect, ElSpace, ElTag } from 'element-plus'
import { createLayer } from 'vue-layerx'
import { ElDialog } from 'element-plus'
import HelloWorld from './HelloWorld.vue'
import messages from './messages'

const { t } = useDemoI18n(messages)

const mode = ref<'create' | 'edit'>('edit')

const useDialog = createLayer(ElDialog, {
  props: {
    width: '420px',
    appendToBody: true,
    destroyOnClose: true,
    title: t('title'),
  },
})

const dialog = useDialog(HelloWorld, () => ({
  props: { mode: mode.value },
}))

const lastOpen = ref(t('notOpened'))

function openDollar() {
  dialog.$open({ id: 1 })
  lastOpen.value = '$open({ id: 1 })'
}

function openProps() {
  dialog.open({ props: { id: 1 } })
  lastOpen.value = 'open({ props: { id: 1 } })'
}

function close() {
  dialog.close()
  lastOpen.value = 'close()'
}
</script>

<template>
  <div class="basic">
    <p class="basic__label">{{ t('modeLabel') }}</p>
    <ElSelect v-model="mode" style="width: 140px; margin-bottom: 12px">
      <ElOption label="edit" value="edit" />
      <ElOption label="create" value="create" />
    </ElSelect>

    <ElSpace wrap>
      <ElButton type="primary" @click="openDollar">$open({ id: 1 })</ElButton>
      <ElButton @click="openProps">open({ props: { id: 1 } })</ElButton>
      <ElButton @click="close">close()</ElButton>
    </ElSpace>

    <p class="basic__last">
      {{ t('lastCall') }}
      <ElTag size="small" type="info">{{ lastOpen }}</ElTag>
    </p>
  </div>
</template>

<style scoped>
.basic__label {
  margin: 0 0 6px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.basic__last {
  margin: 12px 0 0;
  font-size: 13px;
  color: var(--el-text-color-regular);
}
</style>
