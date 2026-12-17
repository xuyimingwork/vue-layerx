<script setup lang="ts">
import { ref, watch } from 'vue'
import { ElButton, ElForm, ElFormItem, ElInput, ElMessage } from 'element-plus'
import { useAsync, useAsyncData } from 'vue-asyncx'
import { defineLayer, LayerTemplate } from 'vue-layerx'
import { createCustomerApi, getCustomerFormSeedApi } from './api'

const emit = defineEmits<{
  done: [name: string]
  cancel: []
}>()

const name = ref('')
const company = ref('')

const { formSeed, queryFormSeedLoading } = useAsyncData(
  'formSeed',
  () => getCustomerFormSeedApi(),
  { immediate: true },
)

watch(formSeed, (seed) => {
  if (seed) company.value = seed.company
})

const layer = defineLayer({
  props: {
    title: '新建客户资料',
    width: '440px',
    direction: 'rtl',
    size: '420px',
  },
  content: {
    closeOn: ['done', 'cancel'],
  },
})

const { createCustomer, createCustomerLoading } = useAsync('createCustomer', () => {
  const value = name.value.trim()
  if (!value) {
    ElMessage.warning('请填写姓名')
    return
  }
  return createCustomerApi({ name: value, company: company.value.trim() }).then(() => {
    ElMessage.success(`已创建客户：${value}`)
    emit('done', value)
  })
})

function cancel() {
  emit('cancel')
}
</script>

<template>
  <div v-loading="queryFormSeedLoading && !formSeed" class="customer-body">
    <ElForm v-if="formSeed" label-width="72px" @submit.prevent="createCustomer">
      <ElFormItem label="姓名">
        <ElInput v-model="name" placeholder="客户联系人" />
      </ElFormItem>
      <ElFormItem label="公司">
        <ElInput v-model="company" placeholder="选填" />
      </ElFormItem>
    </ElForm>
  </div>

  <LayerTemplate :to="layer" name="footer" visible-outside>
    <div :class="['form-footer', { 'form-footer--inline': !layer.exists }]">
      <ElButton
        type="primary"
        :loading="createCustomerLoading"
        :disabled="queryFormSeedLoading"
        @click="createCustomer"
      >
        创建
      </ElButton>
      <ElButton v-if="layer.exists" @click="cancel">关闭</ElButton>
    </div>
  </LayerTemplate>
</template>

<style scoped>
.customer-body {
  position: relative;
  min-height: 96px;
}

.form-footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  width: 100%;
}

.form-footer--inline {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--el-border-color-lighter);
}
</style>
