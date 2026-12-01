<script setup lang="ts">
import { ref } from 'vue'
import { ElButton, ElSpace, ElTag } from 'element-plus'
import { useDialog } from '../shared/layers'
import UserForm from './UserForm.vue'

const lastEvent = ref('尚未操作')

const dialog = useDialog(UserForm, {
  props: {
    onOk: (valid: boolean) => {
      if (valid === true) {
        lastEvent.value = 'ok(true) → 已关闭'
      } else {
        lastEvent.value = 'ok(false) → 未关闭'
      }
    },
    onCancel: () => {
      lastEvent.value = 'cancel → 已关闭'
    },
  },
  container: {
    props: { title: '调用方 closeOn' },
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
  lastEvent.value = '已打开 · 可点「外部 close()」'
}

function manualClose() {
  dialog.close()
  lastEvent.value = '外部 close() → 已关闭'
}
</script>

<template>
  <div class="close-on">
    <ElSpace wrap>
      <ElButton type="primary" @click="open">打开弹层</ElButton>
      <ElButton @click="manualClose">外部 close()</ElButton>
    </ElSpace>
    <p class="close-on__last">
      最近事件：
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
