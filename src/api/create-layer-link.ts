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
 * Expose a content component's container-side config through a "link", without
 * opening a layer.
 *
 * A content component declares its container-side config next to itself with
 * `defineLayer()` / `LayerTemplate` (the same declarations it uses inside a
 * layer). Of that config a link only exposes the container `props` / `slots`:
 * `component` / `model` are not used (the container component is `:as` on
 * `LinkContainer`, and visibility belongs to the layer instance). The link
 * exposes that config for:
 * - `LinkContainer`: renders a container component with the declared props / slots
 * - `LinkSlot` / `getLinkProp` / `getLink`: read the declared slots / props
 *   wherever they are rendered (e.g. a layout header or toolbar); `LinkContainer`
 *   is optional
 *
 * Content and reader sides do not need to be nested or even related in the
 * tree — put `LinkContent` where the content should render, and read the
 * declared config elsewhere under the same link (sibling, layout shell, or
 * inside `LinkContainer`).
 *
 * Here "container" means the container side of the layer config (the
 * presentation component — Dialog / Drawer / layout shell), not a wrapper that
 * must enclose the content.
 *
 * - One link exposes one content root's config at a time. Create one per
 *   business instance (page / widget); avoid a module-level singleton unless
 *   you intentionally share one link.
 * - Only the config declared by the currently active `LinkContent` is in
 *   effect. When that content is cached by `KeepAlive`, deactivation clears
 *   the link's current config and reactivation restores that content's own
 *   declarations.
 *
 * @example
 * ```vue
 * <!-- DetailLayout.vue: layout reads the content's declarations, no LinkContainer needed -->
 * <script setup lang="ts">
 * import { createLayerLink } from 'vue-layerx'
 * import UserDetail from './UserDetail.vue'
 *
 * const { LinkContent, LinkSlot, getLinkProp } = createLayerLink()
 * </script>
 *
 * <template>
 *   <header>{{ getLinkProp('title', 'Detail') }}</header>
 *   <LinkContent :as="UserDetail" user-id="1" />
 *   <footer><LinkSlot name="actions" /></footer>
 * </template>
 * ```
 *
 * ```vue
 * <!-- Or render the declared container component directly through LinkContainer -->
 * <script setup lang="ts">
 * import { createLayerLink } from 'vue-layerx'
 * import DetailLayout from './DetailLayout.vue'
 * import UserDetail from './UserDetail.vue'
 *
 * const { LinkContainer, LinkContent } = createLayerLink()
 * </script>
 *
 * <template>
 *   <LinkContainer :as="DetailLayout">
 *     <LinkContent :as="UserDetail" user-id="1" />
 *   </LinkContainer>
 * </template>
 * ```
 *
 * For routed content, pass the page component (or, in Vue 3, the `Component`
 * from a `RouterView` slot) as `:as`; see {@link LinkAs}.
 */
export function createLayerLink(): LayerLink {
  // One define store per LinkContent setup scope (stable across KeepAlive).
  const { store, useScopeStore } = createKeepAliveStore(() =>
    withLayerStore(reactive({}), 'define'),
  )
  const data = computed<LayerConfigNodeContainer>(() => {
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
      const slots = useSlots()
      const container = shallowRef<ComponentPublicInstance | Element | null>(
        null,
      )
      expose({ container })

      return () => {
        if (props.as == null) {
          container.value = null
          return null
        }

        // Local slots override declared same-name slots (mergeNodeContainer).
        const merged = mergeNodeContainer(
          data.value,
          {
            props: toValue(attrs) as LayerProps,
            slots: slots as Record<string, LayerSlotRender>,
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
        // Presence of the declared slot is decided by the key, not its output.
        // Declared slots are already single-rooted by LayerSlotFragment.
        const declared = getLink().slots[props.name]
        if (declared) return declared(toValue(attrs) as Record<string, unknown>)
        return normalizeComponentRoot(slots.default?.() ?? null)
      }
    },
  })

  /**
   * Read a container prop declared by the content component by name, with an
   * optional default (`undefined` only falls back; `null` is returned as-is).
   * Returns a plain value (not a ref): read it inside a template / computed /
   * watch to stay reactive; a top-level snapshot is one-shot, matching
   * `defineProps` semantics.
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
   * Read the current container-side config as a whole: declared container
   * `props` and `slots`, empty objects when nothing is declared. No fallback is
   * applied; use `getLinkProp` / `LinkSlot` for defaults. `props` / `slots` are
   * getters so reading them at the use site stays reactive (destructuring is
   * one-shot).
   */
  function getLink(): LinkData {
    return {
      get props() {
        return data.value.props ?? {}
      },
      get slots() {
        return data.value.slots ?? {}
      },
    }
  }

  return { LinkContainer, LinkContent, LinkSlot, getLinkProp, getLink }
}
