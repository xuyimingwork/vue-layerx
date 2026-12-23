<script setup lang="ts">
import { ElButton, ElDrawer } from 'element-plus'

withDefaults(
  defineProps<{
    modelValue?: boolean
    title?: string
    direction?: 'rtl' | 'ltr' | 'ttb' | 'btt'
    size?: string | number
    destroyOnClose?: boolean
    appendToBody?: boolean
  }>(),
  {
    direction: 'rtl',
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
  <ElDrawer
    :model-value="modelValue"
    :title="title"
    :direction="direction"
    :size="size"
    :destroy-on-close="destroyOnClose"
    :append-to-body="appendToBody"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <slot />

    <template #footer>
      <div class="chat-shell__toolbar">
        <ElButton @click="close">关闭</ElButton>
        <slot name="actions" />
      </div>
    </template>
  </ElDrawer>
</template>

<style scoped>
.chat-shell__toolbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}
</style>
