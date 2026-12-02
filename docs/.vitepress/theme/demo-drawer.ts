import { markRaw, reactive, ref, shallowRef, type Component } from 'vue'
import { ElDrawer } from 'element-plus'
import { createLayer } from 'vue-layerx'
import type { DemoFile } from './components/DemoBlock.vue'
import DemoDrawerPanel from './components/DemoDrawerPanel.vue'
import { demoRegistry } from './demo-registry'

const WIDE_IDS = new Set(['confirm', 'config-merge', 'basic-reopen'])

type Localized = { zh: string; en: string }

type PanelState = {
  loading: boolean
  error: Localized | null
  files: DemoFile[]
  hint?: string
  hintEn?: string
  title: string
  titleEn?: string
  size: string
}

const panelState = reactive<PanelState>({
  loading: false,
  error: null,
  files: [],
  hint: undefined,
  hintEn: undefined,
  title: '',
  titleEn: undefined,
  size: 'min(560px, 92vw)',
})

/** 当前站点语言，由 DemoDrawerHost 同步（抽屉模块不在 setup 中，无法直接用 useData） */
const drawerIsEn = ref(false)

export function setDrawerLocale(isEn: boolean) {
  drawerIsEn.value = isEn
}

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
    error: panelState.error ? (drawerIsEn.value ? panelState.error.en : panelState.error.zh) : null,
    demo: drawerDemo.value,
    files: panelState.files,
    hint: panelState.hint,
    hintEn: panelState.hintEn,
  },
  container: {
    props: {
      title: drawerIsEn.value && panelState.titleEn ? panelState.titleEn : panelState.title,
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
  // markRaw: 组件对象会经过 vue-layerx 的 reactive store 读出，未 markRaw 会被包成 proxy 并告警
  if ('demo' in partial) drawerDemo.value = demo ? markRaw(demo) : null
}

export async function openDemoDrawer(id: string) {
  const width = drawerWidthFor(id)
  const size = `min(${width}px, 92vw)`
  const entry = demoRegistry[id]

  if (!entry) {
    resetPanel({
      loading: false,
      error: { zh: `未知示例：${id}`, en: `Unknown demo: ${id}` },
      files: [],
      hint: undefined,
      hintEn: undefined,
      title: id,
      titleEn: undefined,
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
    titleEn: undefined,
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
      titleEn: loaded.titleEn,
      size: `min(${loaded.width ?? width}px, 92vw)`,
      demo: loaded.demo,
    })
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e)
    resetPanel({
      loading: false,
      error: { zh: message, en: message },
      files: [],
      hint: undefined,
      hintEn: undefined,
      title: id,
      titleEn: undefined,
      size,
      demo: null,
    })
  }
}

export function closeDemoDrawer() {
  demoDrawer.close()
}
