<script setup lang="ts">
import { ElButton } from 'element-plus'

const emit = defineEmits<{
  ok: []
}>()
</script>

<template>
  <div class="form">
    <p class="form__body">内容组件声明了 <code>extra</code> 插槽：</p>
    <slot name="extra" />
    <div class="form__actions">
      <ElButton type="primary" @click="emit('ok')">确定</ElButton>
    </div>
  </div>
</template>

<style scoped>
.form__body {
  margin: 0 0 4px;
  font-size: 14px;
  line-height: 1.6;
}

.form__body code {
  padding: 1px 4px;
  border-radius: 3px;
  background: var(--el-fill-color-light);
  font-size: 12px;
}

.form__actions {
  margin-top: 16px;
}
</style>
