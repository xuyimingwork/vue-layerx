import {
  computed,
  defineComponent,
  getCurrentScope,
  markRaw,
  onUnmounted,
  reactive,
  shallowRef,
  type ComputedRef,
} from 'vue'
import type { LayerConfigFragment, LayerSlotRender } from '@/types/config'
import type {
  LayerStoreKey,
  LayerStoreTemplate,
  LayerStoreMethods,
} from '@/types/store'
import { del, h, set, normalizeComponentRoot } from '@/compat'
import { warn } from '@/shared/utils'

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
 * multi-child gets a `<layer-fragment>` shell via `normalizeComponentRoot` (no Fragment).
 */
const LayerSlotFragment = defineComponent({
  name: 'LayerSlotFragment',
  setup(_, { slots }) {
    return () => normalizeComponentRoot(slots.default?.())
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
    if (!node?.slots) continue
    next[side] = {
      ...node,
      slots: Object.fromEntries(
        Object.entries(node.slots).map(([name, render]) => [
          name,
          toKeyedSlotRender(id, name, render),
        ]),
      ),
    }
  }
  return next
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
  const source = shallowRef<ComputedRef<LayerConfigFragment> | null>(null)
  // Pre-declare side keys so Vue 2 can track set/del (missing keys collect no deps).
  const scoped: LayerConfigFragment = reactive({
    container: undefined,
    content: undefined,
  })
  let currentId: number | null = null

  function clearTemplate() {
    set(scoped, 'container', undefined)
    set(scoped, 'content', undefined)
  }

  function setup(next: ComputedRef<LayerConfigFragment>) {
    // Callers must pass already-normalized fragments (toFragment* / normalizeAdapter).
    clearTemplate()
    const id = (currentId = ++uid)
    // Capture generation at begin; re-wrap when source slots change reactively.
    source.value = computed(() => toScopedFragment(id, next.value))

    // Module-level useLayer() has no active scope, so the pair stays until overwritten.
    if (getCurrentScope()) {
      onUnmounted(() => {
        if (currentId !== id) return
        source.value = null
        currentId = null
        clearTemplate()
      })
    }

    const template: LayerStoreTemplate = ({ name, side, render }) => {
      if (currentId !== id) return () => {}

      if (!scoped[side]) set(scoped, side, {})
      if (!scoped[side]!.slots) set(scoped[side]!, 'slots', {})
      const slots = scoped[side]!.slots!

      if (slots[name]) {
        warn(
          `Duplicate LayerTemplate name="${name}" in ${key}:template.${side}; latter wins`,
        )
      }
      const slotRender = toKeyedSlotRender(id, name, render)
      set(slots, name, slotRender)
      return () => {
        if (currentId !== id) return
        if (slots[name] !== slotRender) return
        del(slots, name)
      }
    }

    return { template }
  }

  Object.defineProperties(store, {
    [key]: {
      get() {
        // markRaw: reading store[key] on reactive(store) runs get → this getter →
        // then toReactive(plain fragment), which auto-unwraps nested Refs in props.
        // (ADR 0003 — field-level Ref is not a live config API.)
        return source.value?.value ? markRaw(source.value.value) : EMPTY
      },
      enumerable: true,
      configurable: true,
    },
    [`${key}:template`]: {
      get() {
        return scoped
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
