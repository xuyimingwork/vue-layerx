<script setup lang="ts">
import { ElButton, ElSpace } from 'element-plus'
import { defineLayer } from 'vue-layerx'

const props = defineProps<{
  mode?: 'create' | 'edit'
}>()

const emit = defineEmits<{
  ok: []
  cancel: []
}>()

const layer = defineLayer(() => ({
  props: {
    title: props.mode === 'edit' ? '编辑用户' : '新建用户',
    width: '420px',
  },
  content: {
    closeOn: ['cancel', { event: 'ok', when: 'always' }],
  },
}))
</script>

<template>
  <div class="panel">
    <p>内容组件：普通的 Vue 组件</p>
    <p class="mode">
      mode：<code>{{ mode ?? '（无）' }}</code>
      ·
      {{ layer.exists ? '弹层中（defineLayer 生效）' : '普通使用（defineLayer 不生效）' }}
    </p>
    <ElSpace v-if="layer.exists" style="margin-top: 12px">
      <ElButton @click="emit('cancel')">取消</ElButton>
      <ElButton type="primary" @click="emit('ok')">确定</ElButton>
    </ElSpace>
  </div>
</template>

<style scoped>
.panel {
  padding: 12px 14px;
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
}

.panel p {
  margin: 0;
}

.mode {
  margin-top: 8px;
  color: var(--vp-c-text-2);
  font-size: 13px;
}

.mode code {
  padding: 1px 4px;
  border-radius: 3px;
  background: var(--vp-c-bg);
  font-size: 12px;
}
</style>
