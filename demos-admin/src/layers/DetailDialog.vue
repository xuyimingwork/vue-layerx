<script setup lang="ts">
import { ElButton, ElDialog } from 'element-plus'

withDefaults(
  defineProps<{
    modelValue?: boolean
    title?: string
    width?: string
    destroyOnClose?: boolean
    appendToBody?: boolean
  }>(),
  {
    width: '520px',
    destroyOnClose: true,
    appendToBody: true,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

function close() {
  emit('update:modelValue', false)
}
</script>

<template>
  <ElDialog
    :model-value="modelValue"
    :title="title"
    :width="width"
    :destroy-on-close="destroyOnClose"
    :append-to-body="appendToBody"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <slot />

    <template #footer>
      <div class="detail-dialog__footer">
        <ElButton @click="close">关闭</ElButton>
        <slot name="actions" />
      </div>
    </template>
  </ElDialog>
</template>

<style scoped>
.detail-dialog__footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}
</style>
