import {
  defineComponent,
  h,
  watch,
  type ShallowRef,
} from 'vue'
import type { LayerInstanceStoreWithTemplate } from '@/types/store'
import type { LayerClosePayload } from '@/types/confirm'
import type { LayerHost } from '@/types/instance'
import { createLayerView } from '@/runtime/layer-view'
import {
  createPlatformRoot,
  getHostComponents,
  toPlatformVNodeData,
  type PlatformRootHandle,
} from '@/compat'

export interface LayerAppState {
  visible: boolean
}

export interface LayerAppHandle {
  readonly mounted: boolean
  unmount: () => void
}

function canUseDom(): boolean {
  return typeof document !== 'undefined'
}

let uid = 0

/**
 * Mount LayerView into document.body while `state.visible` is used for open.
 * Platform attach lives in compat `createPlatformRoot` (`setup` / `mount` / `unmount`).
 */
export function createLayerApp(options: {
  store: LayerInstanceStoreWithTemplate
  state: LayerAppState
  host: ShallowRef<LayerHost | null>
  close: (payload: LayerClosePayload) => void
}): LayerAppHandle {
  const { store, state, host, close } = options

  let el: HTMLElement | null = null
  let platform: PlatformRootHandle | null = null

  const LayerApp = defineComponent({
    name: `LayerApp${++uid}`,
    setup() {
      platform!.setup()
      const LayerView = createLayerView({
        components: getHostComponents(host.value),
      })
      return () =>
        h(
          LayerView,
          toPlatformVNodeData({
            visible: state.visible,
            store,
            onClose: close,
          }) as never,
        )
    },
  })

  function prepare() {
    el = document.createElement('div')
    document.body.appendChild(el)
  }

  function mount() {
    if (!canUseDom()) return
    if (platform && platform.host !== host.value) unmount()
    if (platform) return
    prepare()
    try {
      platform = createPlatformRoot({ root: LayerApp, host: host.value })
      platform.mount(el!)
    } catch (err) {
      // Roll back the portal (`el` / `platform`) and rethrow the mount error.
      // Do not call `close()` or reset Instance state (`visible`, pending confirm):
      // a mount failure is an infrastructure error, not a session close.
      // Automatically settling confirm here would conflate the two and require
      // callers to handle a new failure outcome. Mount failures are also generally
      // unexpected errors to fix, not transient failures to retry automatically.
      // `visible` is independent of `mounted` (e.g. in SSR), so the session
      // remains active until explicitly closed or unmounted.
      unmount()
      throw err
    }
  }

  function unmount() {
    platform?.unmount()
    platform = null
    el?.remove()
    el = null
  }

  watch(
    () => state.visible,
    () => {
      if (!state.visible) return
      mount()
    },
    { immediate: true },
  )

  return {
    get mounted() {
      return platform !== null
    },
    unmount,
  }
}
