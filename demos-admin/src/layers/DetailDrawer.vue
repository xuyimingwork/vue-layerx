<script setup lang="ts">
import { ElDrawer } from 'element-plus'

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
    size: '420px',
    destroyOnClose: true,
    appendToBody: true,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()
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
    <template #header="{ titleId, titleClass }">
      <div class="detail-drawer__header">
        <span :id="titleId" :class="titleClass">{{ title }}</span>
        <div class="detail-drawer__header-end">
          <slot name="actions" />
        </div>
      </div>
    </template>

    <slot />
  </ElDrawer>
</template>

<style scoped>
.detail-drawer__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  padding-right: 8px;
}

.detail-drawer__header-end {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}
</style>
