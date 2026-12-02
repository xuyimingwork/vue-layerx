<script setup lang="ts">
import { useDemoI18n } from '../../.vitepress/theme/demo-i18n'
import { ElButton, ElDialog, ElForm, ElFormItem, ElInput } from 'element-plus'
import { ref, watch } from 'vue'
import { defineLayer, LayerNoContainer } from 'vue-layerx'
import { definePathSetupCount } from './stats'
import messages from './messages'

const { t } = useDemoI18n(messages)

definePathSetupCount.value++

defineLayer({
  component: LayerNoContainer,
  content: { closeOn: ['success'] },
})

const props = defineProps<{
  modelValue?: boolean
  title?: string
  width?: string
  mode?: 'create' | 'edit'
  initialName?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  success: [name: string]
}>()

const name = ref(props.initialName ?? '')

watch(
  () => props.initialName,
  (value) => {
    if (value !== undefined) name.value = value
  },
)

function close() {
  emit('update:modelValue', false)
}

function submit() {
  if (!name.value.trim()) return
  emit('success', name.value.trim())
}
</script>

<template>
  <ElDialog
    :model-value="modelValue"
    :title="title ?? (mode === 'edit' ? t('editUser') : t('createUser'))"
    :width="width ?? '480px'"
    destroy-on-close
    append-to-body
    @update:model-value="emit('update:modelValue', $event)"
  >
    <ElForm label-width="72px" @submit.prevent="submit">
      <ElFormItem :label="t('nameLabel')">
        <ElInput v-model="name" :placeholder="t('namePlaceholder')" autofocus />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton @click="close">{{ t('cancel') }}</ElButton>
      <ElButton type="primary" @click="submit">{{ t('save') }}</ElButton>
    </template>
  </ElDialog>
</template>
