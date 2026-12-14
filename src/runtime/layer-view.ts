import {
  computed,
  defineComponent,
  provide,
  reactive,
  ref,
  watch,
  type Component,
  type ComputedRef,
  type PropType,
} from 'vue'
import { mergeFragment, toFragmentFromContainer } from '@/config/fragment'
import { bindLayer } from '@/config/bind'
import type {
  LayerBound,
  LayerConfigContainer,
  LayerConfigFragmentAdapted,
} from '@/types'
import type { LayerClosePayload } from '@/types/confirm'
import type {
  LayerInstanceStoreWithTemplate,
  LayerViewStoreWithTemplate,
} from '@/types/store'
import { withLayerStore } from '@/runtime/layer-store'
import { useLayerNodeLife } from '@/runtime/layer-node-life'
import { LAYER_VIEW_KEY } from '@/shared/injection-keys'
import { warn } from '@/shared/warn'
import {
  getSetupInstance,
  isLayerContent,
  toValue,
  useLayerViewRender,
  type MaybeRefOrGetter,
} from '@/compat'

/** merge → adapt → refs → bind */
function useLayerBound({
  store,
  defineStore,
  visible,
  onUpdateVisible,
}: {
  store: LayerInstanceStoreWithTemplate
  defineStore: LayerViewStoreWithTemplate
  visible: ComputedRef<boolean>
  onUpdateVisible: (value: boolean, payload?: LayerClosePayload) => void
}): ComputedRef<LayerBound> {
  const containerLife = useLayerNodeLife()
  const contentLife = useLayerNodeLife()

  const merged = computed(() =>
    mergeFragment(
      store.create,
      defineStore['define:template'],
      defineStore.define,
      store['use:template'],
      store.use,
      store.open,
    ),
  )

  const adapted = computed(() => {
    const adapter = store.create.adapter
    const fragment = merged.value
    // Merge result is LayerConfigFragment; adapter authors type against Adapted.
    return adapter
      ? adapter(fragment as LayerConfigFragmentAdapted)
      : fragment
  })

  const withRefs = computed(() => mergeFragment(store.refs, adapted.value))

  return computed(() => {
    // One bag per side per config bind; older binds keep their closed-over bag.
    const container = containerLife.bind()
    const content = contentLife.bind()

    const close = (payload?: LayerClosePayload) => {
      if (payload?.source === 'container' && container.expired) return
      if (payload?.source === 'content' && content.expired) return
      onUpdateVisible(false, payload)
    }

    return bindLayer({
      fragment: withRefs.value,
      visible: visible.value,
      close,
      toContainerProps: container.toProps,
      toContentProps: content.toProps,
    })
  })
}

/**
 * Dev warn when the layer is open but bind produced no container
 * (typically createLayer adapter dropped container.component).
 * immediate: LayerView often mounts after open(), when visible is already true.
 */
function useWarnMissingContainer(
  visible: ComputedRef<boolean>,
  bound: ComputedRef<LayerBound>,
) {
  watch(
    [visible, () => bound.value.container],
    ([isVisible, container]) => {
      if (!isVisible || container) return
      warn(
        'layer is visible but has no container.component (check createLayer adapter); skip render',
      )
    },
    { flush: 'post', immediate: true },
  )
}

/**
 * Open counter: ++ on each visible false→true.
 * Distinct from `contentId` (content vnode key). LayerView currently feeds this
 * value to `useLayerViewRender` as contentId; slot keys use setup generation instead.
 */
function useOpenId(visible: ComputedRef<boolean>): ComputedRef<string> {
  const openId = ref(0)
  watch(
    visible,
    (current, prev) => {
      if (!current || prev) return
      openId.value++
    },
    {
      flush: 'sync',
      immediate: true,
    },
  )
  return computed(() => `${openId.value}`)
}

/** Inject bridge for defineLayer / creator LayerTemplate → defineStore. */
function provideLayerViewBridge(defineStore: LayerViewStoreWithTemplate) {
  const defined = new WeakSet<object>()

  provide(LAYER_VIEW_KEY, {
    define(source: MaybeRefOrGetter<LayerConfigContainer>) {
      const instance = getSetupInstance()
      if (!isLayerContent(instance)) return null

      if (defined.has(instance)) {
        warn(
          'defineLayer() called more than once in the same setup; latter wins',
        )
      } else {
        defined.add(instance)
      }

      // Slot keying / LayerSlotFragment lives in store.setup (generation id).
      const { template } = defineStore.setup(
        computed(() => toFragmentFromContainer(toValue(source))),
      )

      return {
        template({ name, render }) {
          return template({
            name,
            side: 'container',
            render,
          })
        },
      }
    },
  })
}

/** One LayerView per mount, with the host's locally registered components. */
export function createLayerView(options?: {
  components?: Record<string, Component>
}) {
  return defineComponent({
    name: 'LayerView',
    components: options?.components ?? {},
    props: {
      visible: {
        type: Boolean,
        required: true,
      },
      store: {
        type: Object as PropType<LayerInstanceStoreWithTemplate>,
        required: true,
      },
    },
    emits: {
      'update:visible': (_visible: boolean, _payload?: LayerClosePayload) => true,
    },
    setup(props, { emit }) {
      const visible = computed(() => props.visible)
      const defineStore = withLayerStore(reactive({}), 'define')

      const openId = useOpenId(visible)

      provideLayerViewBridge(defineStore)

      const bound = useLayerBound({
        store: props.store,
        defineStore,
        visible,
        onUpdateVisible: (value, payload) => emit('update:visible', value, payload),
      })
      useWarnMissingContainer(visible, bound)

      const render = useLayerViewRender(bound, visible)
      // contentId arg: today = openId only (not a full content-identity scheme).
      return () => render(openId.value)
    },
  })
}
