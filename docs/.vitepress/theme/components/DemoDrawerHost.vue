<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'
import { ElDrawer } from 'element-plus'
import DemoBlock from './DemoBlock.vue'
import {
  closeDemoDrawer,
  drawerDemo,
  drawerError,
  drawerFiles,
  drawerLoading,
  drawerMeta,
  drawerOpen,
} from '../demo-drawer'

const { lang } = useData()
const isEn = computed(() => lang.value?.startsWith('en'))

const hint = computed(() => {
  const meta = drawerMeta.value
  if (!meta) return ''
  return isEn.value ? (meta.hintEn ?? meta.hint ?? '') : (meta.hint ?? '')
})

const loadingText = computed(() => (isEn.value ? 'Loading demo…' : '加载示例中…'))
const size = computed(() => {
  const w = drawerMeta.value?.width ?? 440
  return `min(${w}px, 92vw)`
})
</script>

<template>
  <ElDrawer
    :model-value="drawerOpen"
    direction="rtl"
    :size="size"
    :title="drawerMeta?.title ?? ''"
    append-to-body
    destroy-on-close
    class="demo-drawer"
    @update:model-value="(v: boolean) => !v && closeDemoDrawer()"
  >
    <p v-if="hint" class="demo-drawer__hint">{{ hint }}</p>

    <div v-if="drawerLoading" class="demo-drawer__status">{{ loadingText }}</div>
    <p v-else-if="drawerError" class="demo-drawer__error">{{ drawerError }}</p>
    <DemoBlock
      v-else-if="drawerDemo"
      :demo="drawerDemo"
      :files="drawerFiles"
      :preview-only="false"
    />
  </ElDrawer>
</template>

<style scoped>
.demo-drawer__hint {
  margin: 0 0 14px;
  padding: 10px 12px;
  border-radius: 6px;
  background: var(--vp-c-bg-soft);
  font-size: 13px;
  line-height: 1.55;
  color: var(--vp-c-text-2);
}

.demo-drawer__status,
.demo-drawer__error {
  margin: 0;
  padding: 16px;
  font-size: 13px;
  color: var(--vp-c-text-3);
}

.demo-drawer__error {
  color: var(--vp-c-danger-1);
}
</style>

<style>
.demo-drawer.el-drawer {
  z-index: 40;
}

.demo-drawer .el-drawer__body {
  padding-top: 8px;
}

.demo-drawer .demo-block {
  margin: 0;
}
</style>
