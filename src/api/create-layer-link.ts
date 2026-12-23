import {
  computed,
  defineComponent,
  reactive,
  shallowRef,
  useSlots,
  type Component,
  type ComponentPublicInstance,
  type PropType,
  type VNode,
} from 'vue'
import { mergeFragment } from '@/config/fragment'
import { mergeNodeContainer, mergeProps } from '@/config/node'
import type { LayerLink } from '@/types'
import type {
  LayerConfigNodeContainer,
  LayerProps,
  LayerSlotRender,
} from '@/types/config'
import { toValue, useAttrs } from '@/compat'
import { provideLayerDefine } from '@/runtime/layer-define'
import { withLayerStore } from '@/runtime/layer-store'
import {
  createLayerContentVNode,
  createLayerVNode,
} from '@/runtime/layer-vnode'

/** Vue 3 `h` / `<component :is>` clone a VNode, so RouterView slot `Component` fits here. */
type LinkAs = Component | string | VNode

const asProp = {
  type: [Object, String, Function] as PropType<LinkAs>,
  required: true,
}

/**
 * Declarative projection channel: Content writes via `defineLayer` / `LayerTemplate`,
 * Container / Slot read peeled container props + slots.
 *
 * One link ↔ one content root. Create per business instance; avoid a module-level
 * singleton unless you intentionally share one channel.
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
 * const { LinkContainer, LinkContent, LinkSlot } = createLayerLink()
 * ```
 */
export function createLayerLink(): LayerLink {
  const store = withLayerStore(reactive({}), 'define')
  const containerNode = computed<LayerConfigNodeContainer>(
    () => mergeFragment(store['define:template'], store.define).container ?? {},
  )

  const LinkContent = defineComponent({
    name: 'LinkContent',
    inheritAttrs: false,
    props: { as: asProp },
    setup(props, { slots, expose }) {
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

        const merged = mergeNodeContainer(containerNode.value, {
          props: toValue(attrs) as LayerProps,
          slots: ownSlots as Record<string, LayerSlotRender>,
        })
        return createLayerVNode(
          props.as,
          mergeProps(merged.props, {
            ref: (el: ComponentPublicInstance | null) => {
              container.value = el
            },
          }) as Record<string | symbol, unknown>,
          merged.slots,
        )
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

      return () =>
        containerNode.value.slots?.[props.name]?.(
          toValue(attrs) as Record<string, unknown>,
        ) ??
        slots.default?.() ??
        null
    },
  })

  return { LinkContainer, LinkContent, LinkSlot }
}
