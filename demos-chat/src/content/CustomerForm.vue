<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  ElButton,
  ElDescriptions,
  ElDescriptionsItem,
  ElForm,
  ElFormItem,
  ElInput,
  ElMessage,
} from 'element-plus'
import { useAsync, useAsyncData } from 'vue-asyncx'
import { defineLayer, LayerTemplate } from 'vue-layerx'
import {
  createCustomerApi,
  getCustomerApi,
  getCustomerFormSeedApi,
} from './api'

const emit = defineEmits<{
  done: [name: string]
}>()

const name = ref('')
const company = ref('')
const createdId = ref('')

const { formSeed, queryFormSeedLoading } = useAsyncData(
  'formSeed',
  () => getCustomerFormSeedApi(),
  { immediate: true },
)

watch(formSeed, (seed) => {
  if (seed && !createdId.value) company.value = seed.company
})

const { customer, queryCustomer, queryCustomerLoading } = useAsyncData(
  'customer',
  () => (createdId.value ? getCustomerApi(createdId.value) : Promise.resolve(null)),
  {
    watch: createdId,
    immediate: false,
  },
)

const layer = defineLayer(() => ({
  props: {
    title: customer.value ? `客户资料 · ${customer.value.name}` : '新建客户资料',
    width: '440px',
    direction: 'rtl',
    size: '420px',
  },
}))

const { createCustomer, createCustomerLoading } = useAsync('createCustomer', () => {
  if (createdId.value) return
  const value = name.value.trim()
  if (!value) {
    ElMessage.warning('请填写姓名')
    return
  }
  return createCustomerApi({ name: value, company: company.value.trim() }).then(
    async (row) => {
      createdId.value = row.customerId
      await queryCustomer()
      ElMessage.success(`已创建客户：${value}`)
      emit('done', value)
    },
  )
})

const busy = computed(
  () =>
    queryFormSeedLoading.value ||
    queryCustomerLoading.value ||
    createCustomerLoading.value,
)

function resetForm() {
  createdId.value = ''
  name.value = ''
  company.value = formSeed.value?.company ?? ''
}
</script>

<template>
  <div
    v-loading="(queryFormSeedLoading && !formSeed) || (queryCustomerLoading && !customer)"
    class="customer-body"
  >
    <ElDescriptions v-if="customer" :column="1" border size="small">
      <ElDescriptionsItem label="客户编号">{{ customer.customerId }}</ElDescriptionsItem>
      <ElDescriptionsItem label="姓名">{{ customer.name }}</ElDescriptionsItem>
      <ElDescriptionsItem label="公司">{{ customer.company || '—' }}</ElDescriptionsItem>
    </ElDescriptions>

    <ElForm v-else-if="formSeed" label-width="72px" @submit.prevent="createCustomer">
      <ElFormItem label="姓名">
        <ElInput v-model="name" placeholder="客户联系人" />
      </ElFormItem>
      <ElFormItem label="公司">
        <ElInput v-model="company" placeholder="选填" />
      </ElFormItem>
    </ElForm>
  </div>

  <LayerTemplate v-if="!customer" :to="layer" name="actions">
    <ElButton
      type="primary"
      :loading="createCustomerLoading"
      :disabled="busy || !formSeed"
      @click="createCustomer"
    >
      创建
    </ElButton>
  </LayerTemplate>

  <LayerTemplate v-else :to="layer" name="actions">
    <ElButton plain :disabled="busy" @click="resetForm">再建一个</ElButton>
  </LayerTemplate>
</template>

<style scoped>
.customer-body {
  position: relative;
  min-height: 96px;
}
</style>
