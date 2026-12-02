<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, type Component } from 'vue'
import DemoBlock, { type DemoFile } from './DemoBlock.vue'
import { demoRegistry } from '../demo-registry'
import { useIsEn } from '../locale'

const props = defineProps<{ id: string }>()

const isEn = useIsEn()
const demo = shallowRef<Component | null>(null)
const files = ref<DemoFile[]>([])
const titleZh = ref<string | undefined>()
const titleEn = ref<string | undefined>()
const error = ref<string | null>(null)
const loading = ref(true)

const title = computed(() => (isEn.value ? (titleEn.value ?? titleZh.value) : titleZh.value))
const loadingText = computed(() => (isEn.value ? 'Loading demo…' : '加载示例中…'))
const unknownText = computed(() =>
  isEn.value ? `Unknown demo: ${props.id}` : `未知示例：${props.id}`,
)

onMounted(async () => {
  const entry = demoRegistry[props.id]
  if (!entry) {
    error.value = unknownText.value
    loading.value = false
    return
  }
  try {
    const loaded = await entry.load()
    demo.value = loaded.demo
    files.value = loaded.files
    titleZh.value = loaded.title
    titleEn.value = loaded.titleEn
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div v-if="loading" class="shared-demo-loading">{{ loadingText }}</div>
  <p v-else-if="error" class="shared-demo-error">{{ error }}</p>
  <DemoBlock v-else-if="demo" :demo="demo" :files="files" :title="title" />
</template>

<style scoped>
.shared-demo-loading,
.shared-demo-error {
  margin: 16px 0;
  padding: 16px;
  border: 1px dashed var(--vp-c-divider);
  border-radius: 8px;
  font-size: 13px;
  color: var(--vp-c-text-3);
}
.shared-demo-error {
  color: var(--vp-c-danger-1);
  border-color: var(--vp-c-danger-1);
}
</style>
