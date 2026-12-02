<script setup lang="ts">
import { ref, watch } from 'vue'
import { useDemoI18n } from '../../.vitepress/theme/demo-i18n'
import { ElButton, ElCheckbox, ElCheckboxGroup } from 'element-plus'
import { defineLayer, LayerTemplate } from 'vue-layerx'
import { members, type Member } from './members'
import messages from './messages'

const { t } = useDemoI18n(messages)

const props = defineProps<{
  modelValue?: string[]
}>()

const emit = defineEmits<{
  'update:modelValue': [ids: string[]]
  confirm: [selected: Member[]]
  cancel: []
}>()

const selected = ref<string[]>([...(props.modelValue ?? [])])

watch(
  () => props.modelValue,
  (value) => {
    selected.value = [...(value ?? [])]
  },
)

const layer = defineLayer({
  props: {
    title: t('pickerTitle'),
    width: '420px',
  },
  content: {
    // 与文档数组形 closeOn + confirmed 对齐（对象形亦支持，语义等价）
    closeOn: [
      'cancel',
      {
        event: 'confirm',
        when: 'always',
        confirmed: true,
      },
    ],
  },
})

function onSelect(ids: string[]) {
  selected.value = ids
  if (!layer.exists) {
    emit('update:modelValue', [...ids])
  }
}

function confirm() {
  emit(
    'confirm',
    members.filter((m) => selected.value.includes(m.id)),
  )
}

function cancel() {
  emit('cancel')
}
</script>

<template>
  <p class="hint">
    {{ layer.exists ? t('hintInLayer') : t('hintInline') }}
  </p>

  <ElCheckboxGroup :model-value="selected" @update:model-value="onSelect">
    <div v-for="m in members" :key="m.id" class="row">
      <ElCheckbox :value="m.id">
        {{ m.name }}
        <span class="role">· {{ t(m.role) }}</span>
      </ElCheckbox>
    </div>
  </ElCheckboxGroup>

  <LayerTemplate v-if="layer.exists" :to="layer" name="footer">
    <ElButton @click="cancel">{{ t('cancel') }}</ElButton>
    <ElButton type="primary" :disabled="!selected.length" @click="confirm">
      {{ t('confirmPrefix') }}{{ selected.length }}{{ t('confirmSuffix') }}
    </ElButton>
  </LayerTemplate>
</template>

<style scoped>
.hint {
  margin: 0 0 12px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.row {
  margin-bottom: 4px;
}

.role {
  color: var(--el-text-color-secondary);
  font-weight: 400;
}
</style>
