<script setup lang="ts">
import { ElButton, ElSpace } from 'element-plus'

const emit = defineEmits<{
  ok: [valid: boolean]
  cancel: []
}>()
</script>

<template>
  <p style="margin: 0 0 12px">
    点「确定」传 <code>true</code> 才关；「无效确定」传 <code>false</code> 不关（由调用方
    <code>closeOn.when</code> 决定）。
  </p>
  <ElSpace>
    <ElButton @click="emit('cancel')">取消</ElButton>
    <ElButton @click="emit('ok', false)">无效确定</ElButton>
    <ElButton type="primary" @click="emit('ok', true)">确定</ElButton>
  </ElSpace>
</template>
