<script setup lang="ts">
import { ElButton } from 'element-plus'
import { useDialog } from '../shared/layers'
import UserForm from './UserForm.vue'

const dialog = useDialog(UserForm)
</script>

<template>
  <ElButton type="primary" @click="dialog.$open()">打开（内容内 closeOn）</ElButton>
</template>
