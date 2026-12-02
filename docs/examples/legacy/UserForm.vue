<script setup lang="ts">
import { ref, watch } from 'vue'
import { useDemoI18n } from '../../.vitepress/theme/demo-i18n'
import { ElButton, ElForm, ElFormItem, ElInput } from 'element-plus'
import { defineLayer, LayerTemplate } from 'vue-layerx'
import messages from './messages'

const { t } = useDemoI18n(messages)

const props = defineProps<{
  mode?: 'create' | 'edit'
  initialName?: string
}>()

const emit = defineEmits<{
  success: [name: string]
}>()

const name = ref(props.initialName ?? '')

const layer = defineLayer({
  props: {
    title: props.mode === 'edit' ? t('editUserSplit') : t('createUserSplit'),
  },
  content: { closeOn: ['success'] },
})

watch(
  () => props.initialName,
  (value) => {
    if (value !== undefined) name.value = value
  },
)

function submit() {
  if (!name.value.trim()) return
  emit('success', name.value.trim())
}
</script>

<template>
  <ElForm label-width="72px" @submit.prevent="submit">
    <ElFormItem :label="t('nameLabel')">
      <ElInput v-model="name" :placeholder="t('namePlaceholder')" autofocus />
    </ElFormItem>
  </ElForm>

  <LayerTemplate :to="layer" name="footer">
    <ElButton type="primary" @click="submit">{{ t('save') }}</ElButton>
  </LayerTemplate>
</template>
