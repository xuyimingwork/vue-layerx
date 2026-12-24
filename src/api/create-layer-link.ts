import {
  computed,
  defineComponent,
  reactive,
  shallowRef,
  useSlots,
  type ComponentPublicInstance,
  type PropType,
} from 'vue'
import { mergeFragment } from '@/config/fragment'
import { mergeNodeContainer, mergeProps } from '@/config/node'
import type { LayerLink, LinkAs, LinkData } from '@/types'
import type {
  LayerConfigNodeContainer,
  LayerProps,
  LayerSlotRender,
} from '@/types/config'
import { normalizeComponentRoot, toValue, useAttrs } from '@/compat'
import { createKeepAliveStore } from '@/runtime/keep-alive-store'
import { provideLayerDefine } from '@/runtime/layer-define'
import { withLayerStore } from '@/runtime/layer-store'
import {
  createLayerContentVNode,
  createLayerVNode,
} from '@/runtime/layer-vnode'

const asProp = {
  type: [Object, String, Function] as PropType<LinkAs>,
}

/**
 * Declarative delivery channel: Content writes via `defineLayer` / `LayerTemplate`,
 * Container / Slot read peeled container props + slots.
 *
 * One link ↔ one content root. Create per business instance; avoid a module-level
 * singleton unless you intentionally share one channel. When several `LinkContent`
 * instances share a link (e.g. cached by `KeepAlive`), only the currently active one
 * delivers: deactivation clears the delivered config, reactivation restores its own store.
 *
 * Template ref on the shell stays on `LinkContainer` / `LinkContent`.
 * Read the inner `:as` instance from `container` / `content` on that shell.
 *
 * Vue 3 `:as` accepts a component, a registered name, or a VNode
 * (`RouterView` slot `Component`). The VNode is cloned so its props, ref,
 * and vnode hooks stay in place; Link attrs overlay those props.
 * Vue 2 `:as` can be the `RouterView` component itself: vue-router 3
 * forwards vnode data onto the matched page, so `defineLayer` still sees
 * the content root.
 *
 * @example
 * ```ts
 * const { LinkContainer, LinkContent, LinkSlot, getLinkProp, getLink } = createLayerLink()
 * ```
 */
export function createLayerLink(): LayerLink {
  // One define store per LinkContent setup scope (stable across KeepAlive).
  const { store, useScopeStore } = createKeepAliveStore(() =>
    withLayerStore(reactive({}), 'define'),
  )
  const containerNode = computed<LayerConfigNodeContainer>(() => {
    return store.value
      ? mergeFragment(store.value['define:template'], store.value.define).container ?? {}
      : {}
  })

  const LinkContent = defineComponent({
    name: 'LinkContent',
    inheritAttrs: false,
    props: { as: asProp },
    setup(props, { slots, expose }) {
      const store = useScopeStore()
      provideLayerDefine(store)

      const attrs = useAttrs()
      const content = shallowRef<ComponentPublicInstance | Element | null>(null)
      expose({ content })

      return () => {
        if (props.as == null) {
          content.value = null
          return null
        }

        return createLayerContentVNode(
          props.as,
          mergeProps(toValue(attrs) as Record<string | symbol, unknown>, {
            ref: (el: ComponentPublicInstance | null) => {
              content.value = el
            },
          }) as Record<string | symbol, unknown>,
          slots,
        )
      }
    },
  })

  const LinkContainer = defineComponent({
    name: 'LinkContainer',
    inheritAttrs: false,
    props: { as: asProp },
    setup(props, { expose }) {
      const attrs = useAttrs()
      const ownSlots = useSlots()
      const container = shallowRef<ComponentPublicInstance | Element | null>(
        null,
      )
      expose({ container })

      return () => {
        if (props.as == null) {
          container.value = null
          return null
        }

        // Local slots override delivered same-name slots (mergeNodeContainer).
        const merged = mergeNodeContainer(
          containerNode.value,
          {
            props: toValue(attrs) as LayerProps,
            slots: ownSlots as Record<string, LayerSlotRender>,
          },
          {
            props: {
              ref: (el: ComponentPublicInstance | null) => {
                container.value = el
              },
            },
          },
        )
        return createLayerVNode(props.as, merged.props, merged.slots)
      }
    },
  })

  const LinkSlot = defineComponent({
    name: 'LinkSlot',
    inheritAttrs: false,
    props: {
      name: {
        type: String,
        required: true,
      },
    },
    setup(props, { slots }) {
      const attrs = useAttrs()

      return () => {
        // Presence of the delivered slot is decided by the key, not its output.
        // Delivered slots are already single-rooted by LayerSlotFragment.
        const delivered = getLink().slots[props.name]
        if (delivered) return delivered(toValue(attrs) as Record<string, unknown>)
        return normalizeComponentRoot(slots.default?.() ?? null)
      }
    },
  })

  /**
   * Read a peeled define-tier container prop by name, with an optional
   * default. Returns a plain value (not a ref): read it inside a template /
   * computed / watch to stay reactive; a top-level snapshot is one-shot,
   * matching `defineProps` semantics.
   */
  function getLinkProp<T>(name: string, defaultValue: T): T
  function getLinkProp(name: string): unknown
  function getLinkProp<T = unknown>(
    name: string,
    defaultValue?: T,
  ): T | undefined {
    const value = getLink().props[name]
    return (value === undefined ? defaultValue : value) as T | undefined
  }

  /**
   * Read the current delivered config as a whole: peeled container `props` and
   * `slots`, empty objects when nothing is delivered. No fallback is applied;
   * use `getLinkProp` / `LinkSlot` for defaults. `props` / `slots` are getters
   * so reading them at the use site stays reactive (destructuring is one-shot).
   */
  function getLink(): LinkData {
    return {
      get props() {
        return containerNode.value.props ?? {}
      },
      get slots() {
        return containerNode.value.slots ?? {}
      },
    }
  }

  return { LinkContainer, LinkContent, LinkSlot, getLinkProp, getLink }
}
