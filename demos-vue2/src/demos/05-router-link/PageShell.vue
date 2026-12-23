<script setup lang="ts">
import { useRouter } from 'vue-router/composables'

defineProps<{
  title?: string
}>()

const router = useRouter()

function backToList() {
  void router.push({ name: 'router-link-list' })
}
</script>

<template>
  <section class="page-shell">
    <header class="page-shell__toolbar">
      <div class="page-shell__title">
        <el-button type="text" @click="backToList">返回列表</el-button>
        <h1>{{ title || '用户详情' }}</h1>
      </div>
      <div class="page-shell__actions">
        <slot name="actions" />
      </div>
    </header>
    <div class="page-shell__body">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.page-shell {
  border: 1px solid var(--pg-border);
  border-radius: 8px;
  background: var(--pg-surface);
  overflow: hidden;
}

.page-shell__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 16px;
  border-bottom: 1px solid var(--pg-border);
}

.page-shell__title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.page-shell__title h1 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.page-shell__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.page-shell__body {
  padding: 16px;
}
</style>
