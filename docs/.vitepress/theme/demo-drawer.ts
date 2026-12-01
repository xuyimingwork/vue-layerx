import { reactive, shallowRef, type Component } from 'vue'
import { ElDrawer } from 'element-plus'
import { createLayer } from 'vue-layerx'
import type { DemoFile } from './components/DemoBlock.vue'
import DemoDrawerPanel from './components/DemoDrawerPanel.vue'
import { demoRegistry } from './demo-registry'

const WIDE_IDS = new Set(['confirm', 'config-merge', 'basic-reopen'])

type PanelState = {
  loading: boolean
  error: string | null
  files: DemoFile[]
  hint?: string
  hintEn?: string
  title: string
  size: string
}

const panelState = reactive<PanelState>({
  loading: false,
  error: null,
  files: [],
  hint: undefined,
  hintEn: undefined,
  title: '',
  size: 'min(560px, 92vw)',
})

const drawerDemo = shallowRef<Component | null>(null)

export const useDemoDrawer = createLayer(ElDrawer, {
  props: {
    direction: 'rtl',
    appendToBody: true,
    destroyOnClose: true,
    class: 'demo-drawer',
  },
})

/** 模块单例：须在 VitePress Layout 内 bindHost，才能吃到 Element Plus 等 app 上下文 */
export const demoDrawer = useDemoDrawer(DemoDrawerPanel, () => ({
  props: {
    loading: panelState.loading,
    error: panelState.error,
    demo: drawerDemo.value,
    files: panelState.files,
    hint: panelState.hint,
    hintEn: panelState.hintEn,
  },
  container: {
    props: {
      title: panelState.title,
      size: panelState.size,
    },
  },
}))

export function drawerWidthFor(id: string) {
  return WIDE_IDS.has(id) ? 640 : 560
}

function resetPanel(partial: Partial<PanelState> & { demo?: Component | null }) {
  const { demo, ...rest } = partial
  Object.assign(panelState, rest)
  if ('demo' in partial) drawerDemo.value = demo ?? null
}

export async function openDemoDrawer(id: string) {
  const width = drawerWidthFor(id)
  const size = `min(${width}px, 92vw)`
  const entry = demoRegistry[id]

  if (!entry) {
    resetPanel({
      loading: false,
      error: `未知示例：${id}`,
      files: [],
      hint: undefined,
      hintEn: undefined,
      title: id,
      size,
      demo: null,
    })
    demoDrawer.open()
    return
  }

  resetPanel({
    loading: true,
    error: null,
    files: [],
    hint: undefined,
    hintEn: undefined,
    title: id,
    size,
    demo: null,
  })
  demoDrawer.open()

  try {
    const loaded = await entry.load()
    resetPanel({
      loading: false,
      error: null,
      files: loaded.files,
      hint: loaded.hint,
      hintEn: loaded.hintEn,
      title: loaded.title ?? id,
      size: `min(${loaded.width ?? width}px, 92vw)`,
      demo: loaded.demo,
    })
  } catch (e) {
    resetPanel({
      loading: false,
      error: e instanceof Error ? e.message : String(e),
      files: [],
      hint: undefined,
      hintEn: undefined,
      title: id,
      size,
      demo: null,
    })
  }
}

export function closeDemoDrawer() {
  demoDrawer.close()
}
