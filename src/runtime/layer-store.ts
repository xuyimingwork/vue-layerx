import {
  computed,
  defineComponent,
  onUnmounted,
  reactive,
  shallowRef,
  type ComputedRef,
} from 'vue'
import type { LayerConfigFragment, LayerSlotRender } from '@/types/config'
import type {
  LayerStoreKey,
  LayerConfigFragmentSide,
  LayerStoreTemplate,
  LayerStoreMethods,
} from '@/types/store'
import { del, hasSetupContext, h, set, toComponentRoot } from '@/compat'
import { warn } from '@/shared/warn'

export type {
  LayerStoreKey,
  LayerConfigFragmentSide,
  LayerStoreTemplate,
  LayerStoreMethods,
  LayerInstanceStore,
  LayerViewStore,
  LayerInstanceStoreWithTemplate,
  LayerViewStoreWithTemplate,
} from '@/types/store'

/** Stable empty fragment for idle getters; frozen so accidental writes fail loudly. */
const EMPTY: LayerConfigFragment = Object.freeze({}) as LayerConfigFragment

/** Module-wide generation ids for LayerSlotFragment keys (unique across stores). */
let uid = 0

/**
 * Keyed parent for one setup generation. Passthrough default slot; Vue 2
 * multi-child gets a `<layer-fragment>` shell via `toComponentRoot` (no Fragment).
 */
const LayerSlotFragment = defineComponent({
  name: 'LayerSlotFragment',
  setup(_, { slots }) {
    return () => toComponentRoot(slots.default?.() ?? null)
  },
})

/** Wrap one slot render so it mounts under the setup generation's keyed fragment. */
function toKeyedSlotRender(
  id: number,
  name: string,
  render: LayerSlotRender,
): LayerSlotRender {
  return (slotProps = {}) =>
    h(LayerSlotFragment, { key: `${id}:slot:${name}` }, () =>
      render(slotProps ?? {}),
    )
}

/** Re-key container/content slots under the current setup generation. */
function toScopedFragment(
  id: number,
  fragment: LayerConfigFragment,
): LayerConfigFragment {
  if (!fragment.container?.slots && !fragment.content?.slots) return fragment

  const next: LayerConfigFragment = { ...fragment }
  for (const side of ['container', 'content'] as const) {
    const node = fragment[side]
    if (!node) continue
    next[side] = { 
      ...node, 
      slots: node.slots && Object.fromEntries(
        Object.entries(node.slots).map(([name, render]) => [name, toKeyedSlotRender(id, name, render)]),
      )
    }
  }
  return next
}

type LayerStoreScope = {
  readonly fragment: LayerConfigFragment
  readonly template: LayerConfigFragment
  begin: (source: ComputedRef<LayerConfigFragment>) => number
  /** Tear down only when `id` is still the active generation. */
  clear: (id: number) => void
  slot: (
    id: number,
    opts: {
      name: string
      side: LayerConfigFragmentSide
      render: LayerSlotRender
    },
  ) => () => void
}

function createLayerStoreScope(key: LayerStoreKey): LayerStoreScope {
  const source = shallowRef<ComputedRef<LayerConfigFragment> | null>(null)
  // Pre-declare side keys so Vue 2 can track set/del (missing keys collect no deps).
  const template: LayerConfigFragment = reactive({
    container: undefined,
    content: undefined,
  })
  let _id: number | null = null

  function clearTemplate() {
    set(template, 'container', undefined)
    set(template, 'content', undefined)
  }

  function is(id: number) {
    return _id === id
  }

  function getOrCreateTemplateSlots(
    side: LayerConfigFragmentSide,
  ): Record<string, LayerSlotRender> {
    if (!template[side]) set(template, side, {})
    if (!template[side]!.slots) set(template[side]!, 'slots', {})
    return template[side]!.slots!
  }

  return {
    get fragment() {
      return source.value?.value ?? EMPTY
    },
    get template() {
      return template
    },
    begin(next) {
      // Callers must pass already-normalized fragments (toFragment* / normalizeAdapter).
      clearTemplate()
      const id = (_id = ++uid)
      // Capture generation at begin; re-wrap when source slots change reactively.
      source.value = computed(() => toScopedFragment(id, next.value))
      return id
    },
    clear(id) {
      if (_id !== id) return
      source.value = null
      _id = null
      clearTemplate()
    },
    slot(id, { name, side, render }) {
      if (!is(id)) return () => {}

      const slots = getOrCreateTemplateSlots(side)
      if (slots[name]) {
        warn(
          `Duplicate LayerTemplate name="${name}" in ${key}:template.${side}; latter wins`,
        )
      }
      const slotRender = toKeyedSlotRender(id, name, render)
      set(slots, name, slotRender)
      return () => {
        if (!is(id)) return
        if (slots[name] !== slotRender) return
        del(slots, name)
      }
    },
  }
}

export function withLayerStore<
  T extends Record<string, unknown>,
  K extends LayerStoreKey,
>(
  store: T,
  key: K,
): T &
  Record<K | `${K}:template`, LayerConfigFragment> &
  LayerStoreMethods {
  const scope = createLayerStoreScope(key)

  function setup(source: ComputedRef<LayerConfigFragment>) {
    const id = scope.begin(source)

    // Module-level useLayer() has no setup context, so the pair stays until overwritten.
    if (hasSetupContext()) {
      onUnmounted(() => {
        scope.clear(id)
      })
    }

    const template: LayerStoreTemplate = (opts) => scope.slot(id, opts)

    return { template }
  }

  Object.defineProperties(store, {
    [key]: {
      get() {
        return scope.fragment
      },
      enumerable: true,
      configurable: true,
    },
    [`${key}:template`]: {
      get() {
        return scope.template
      },
      enumerable: true,
      configurable: true,
    },
    setup: {
      value: setup,
      enumerable: true,
      configurable: true,
    },
  })

  return store as T &
    Record<K | `${K}:template`, LayerConfigFragment> &
    LayerStoreMethods
}
