import { ref, shallowRef, type Component } from 'vue'
import type { DemoFile } from './components/DemoBlock.vue'
import { demoRegistry } from './demo-registry'

export type DemoDrawerMeta = {
  id: string
  title: string
  hint?: string
  hintEn?: string
  width: number
}

const WIDE_IDS = new Set(['confirm', 'config-merge', 'basic-reopen'])

export const drawerOpen = ref(false)
export const drawerId = ref<string | null>(null)
export const drawerDemo = shallowRef<Component | null>(null)
export const drawerFiles = ref<DemoFile[]>([])
export const drawerMeta = ref<DemoDrawerMeta | null>(null)
export const drawerLoading = ref(false)
export const drawerError = ref<string | null>(null)

export function drawerWidthFor(id: string) {
  return WIDE_IDS.has(id) ? 640 : 560
}

export async function openDemoDrawer(id: string) {
  const entry = demoRegistry[id]
  if (!entry) {
    drawerError.value = `未知示例：${id}`
    drawerId.value = id
    drawerDemo.value = null
    drawerFiles.value = []
    drawerMeta.value = {
      id,
      title: id,
      width: drawerWidthFor(id),
    }
    drawerOpen.value = true
    return
  }

  drawerLoading.value = true
  drawerError.value = null
  drawerId.value = id
  drawerOpen.value = true

  try {
    const loaded = await entry.load()
    drawerDemo.value = loaded.demo
    drawerFiles.value = loaded.files
    drawerMeta.value = {
      id,
      title: loaded.title ?? id,
      hint: loaded.hint,
      hintEn: loaded.hintEn,
      width: loaded.width ?? drawerWidthFor(id),
    }
  } catch (e) {
    drawerDemo.value = null
    drawerFiles.value = []
    drawerError.value = e instanceof Error ? e.message : String(e)
    drawerMeta.value = {
      id,
      title: id,
      width: drawerWidthFor(id),
    }
  } finally {
    drawerLoading.value = false
  }
}

export function closeDemoDrawer() {
  drawerOpen.value = false
}
