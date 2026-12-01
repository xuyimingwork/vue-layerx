<script setup lang="ts">
import { computed, type Component } from 'vue'
import { useData } from 'vitepress'
import type { DemoFile } from './DemoBlock.vue'
import DemoBlock from './DemoBlock.vue'

const props = defineProps<{
  loading?: boolean
  error?: string | null
  demo?: Component | null
  files?: DemoFile[]
  hint?: string
  hintEn?: string
}>()

const { lang } = useData()
const isEn = computed(() => lang.value?.startsWith('en'))

const hint = computed(() =>
  isEn.value ? (props.hintEn ?? props.hint ?? '') : (props.hint ?? ''),
)

const loadingText = computed(() => (isEn.value ? 'Loading demo…' : '加载示例中…'))
</script>

<template>
  <div class="demo-drawer-panel">
    <p v-if="hint" class="demo-drawer-panel__hint">{{ hint }}</p>

    <div v-if="loading" class="demo-drawer-panel__status">{{ loadingText }}</div>
    <p v-else-if="error" class="demo-drawer-panel__error">{{ error }}</p>
    <DemoBlock
      v-else-if="demo"
      :demo="demo"
      :files="files ?? []"
      :preview-only="false"
    />
  </div>
</template>

<style scoped>
.demo-drawer-panel__hint {
  margin: 0 0 14px;
  padding: 10px 12px;
  border-radius: 6px;
  background: var(--vp-c-bg-soft);
  font-size: 13px;
  line-height: 1.55;
  color: var(--vp-c-text-2);
}

.demo-drawer-panel__status,
.demo-drawer-panel__error {
  margin: 0;
  padding: 16px;
  font-size: 13px;
  color: var(--vp-c-text-3);
}

.demo-drawer-panel__error {
  color: var(--vp-c-danger-1);
}
</style>
