import {
  computed,
  markRaw,
  onUnmounted,
  reactive,
  shallowRef,
  type ComponentPublicInstance,
  type ComputedRef,
} from 'vue'
import type {
  LayerConfigFragment,
  LayerConfigFragmentCreate,
  LayerInstance,
  LayerConfigContent,
  LayerCloseOptions,
  LayerClosePayload,
  LayerConfirmResult,
} from '@/types'
import {
  toFragmentFromContent,
  mergeFragment,
  omitRefs,
} from '@/config/fragment'
import { renderless, withTemplateTo } from '@/shared/layer-template-to'
import { withLayerStore } from '@/runtime/layer-store'
import {
  getSetupInstance,
  hasSetupContext,
  toValue,
  type MaybeRefOrGetter,
} from '@/compat'
import type { LayerHost } from '@/types/instance'
import { createLayerApp } from '@/runtime/create-layer-app'
import { LayerConfirmError } from '@/shared/layer-confirm-error'
import { warn } from '@/shared/warn'

type Confirming = {
  resolve: (result: LayerConfirmResult) => void
  reject: (error: LayerConfirmError) => void
}

export function createLayerInstance({
  create,
  use,
}: {
  create: ComputedRef<LayerConfigFragmentCreate>
  use: ComputedRef<LayerConfigFragment>
}): LayerInstance {
  const containerEl = shallowRef<ComponentPublicInstance | null>(null)
  const contentEl = shallowRef<ComponentPublicInstance | null>(null)
  const store = withLayerStore(
    reactive({
      create,
      open: {} as LayerConfigFragment,
      refs: {
        container: {
          props: {
            ref: (el: ComponentPublicInstance | null) => {
              containerEl.value = el
            },
          },
        },
        content: {
          props: {
            ref: (el: ComponentPublicInstance | null) => {
              contentEl.value = el
            },
          },
        },
      } as LayerConfigFragment,
    }),
    'use',
  )
  const { template } = store.setup(use)
  const state = reactive({
    visible: false,
  })
  const host = shallowRef<LayerHost | null>(null)
  let confirming: Confirming | null = null

  const open = (config?: LayerConfigContent) => {
    // markRaw: open is a plain snapshot; without it, reactive(store) deep-proxies
    // the fragment and nested Refs in props become accidental live bindings.
    store.open = markRaw(toFragmentFromContent(config))
    state.visible = true
  }

  const close = (payload: LayerClosePayload = {}) => {
    if (confirming) {
      const args = payload.args ?? []
      const result: LayerConfirmResult = {
        source: payload.source!,
        event: payload.event,
        args,
        data: args[0],
      }
      if (payload.confirmed === true) confirming.resolve(result)
      else confirming.reject(new LayerConfirmError({ code: 'close', result }))
      confirming = null
    }
    state.visible = false
  }

  const app = createLayerApp({
    store,
    state,
    host,
    onUpdateVisible: (value, payload) => {
      /* v8 ignore next -- @preserve */
      if (value) return
      close(payload)
    },
  })

  const dispose = () => {
    close({ source: 'unmount' })
    app.unmount()
  }

  const confirm = (config?: LayerConfigContent) => {
    if (confirming || state.visible) {
      return Promise.reject(new LayerConfirmError({ code: 'busy' }))
    }
    return new Promise<LayerConfirmResult>((resolve, reject) => {
      confirming = { resolve, reject }
      open(config)
    })
  }

  const bindHost = ({ silent = false } = {}) => {
    const current = getSetupInstance() as LayerHost | null
    if (host.value) {
      if (!silent && current && current !== host.value) {
        warn('bindHost() ignored: already bound to another host')
      }
      return
    }
    if (!hasSetupContext()) {
      if (!silent) {
        warn('bindHost() must be called synchronously during setup')
      }
      return
    }
    host.value = current as any
    onUnmounted(() => {
      host.value = null
      dispose()
    })
  }

  const instance: LayerInstance = {
    open(config) {
      if (confirming) {
        warn('open() ignored: confirm() is pending')
        return
      }
      open(config)
    },
    $open(props) {
      instance.open(props === undefined ? undefined : { props })
    },
    confirm,
    $confirm(props) {
      return instance.confirm(props === undefined ? undefined : { props })
    },
    close(options?: LayerCloseOptions) {
      close({ ...options, source: 'instance' })
    },
    unmount: dispose,
    bindHost,
    get content() {
      return state.visible ? contentEl.value : null
    },
    get container() {
      return state.visible ? containerEl.value : null
    },
    clone(config: MaybeRefOrGetter<LayerConfigContent> = {}) {
      return createLayerInstance({
        create,
        use: computed(() =>
          mergeFragment(
            omitRefs(use.value),
            toFragmentFromContent(toValue(config)),
          ),
        ),
      })
    },
    get visible() {
      return state.visible
    },
    get confirming() {
      // state.visible tracks reactivity; confirming alone is a plain local.
      return state.visible && confirming !== null
    },
  }

  bindHost({ silent: true })

  return withTemplateTo(instance, {
    template({ name, container, render }) {
      const dispose = template({
        name,
        side: container ? 'container' : 'content',
        render: (slotProps: Record<string, unknown> = {}) => render(slotProps),
      })
      return { render: renderless, dispose }
    },
  })
}
