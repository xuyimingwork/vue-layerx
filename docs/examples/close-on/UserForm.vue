<script setup lang="ts">
import { ElButton, ElSpace } from 'element-plus'
import { defineLayer } from 'vue-layerx'

const emit = defineEmits<{
  ok: [valid: boolean]
  cancel: []
}>()

defineLayer({
  props: { title: 'closeOn 示例' },
  content: {
    closeOn: [
      'cancel',
      { event: 'ok', when: (valid: boolean) => valid === true },
    ],
  },
})
</script>

<template>
  <p style="margin: 0 0 12px">点「确定」传 <code>true</code> 才关；「无效确定」不关。</p>
  <ElSpace>
    <ElButton @click="emit('cancel')">取消</ElButton>
    <ElButton @click="emit('ok', false)">无效确定</ElButton>
    <ElButton type="primary" @click="emit('ok', true)">确定</ElButton>
  </ElSpace>
</template>
