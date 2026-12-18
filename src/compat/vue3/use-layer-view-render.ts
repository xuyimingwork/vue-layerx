import * as Vue from 'vue'
import {
  computed,
  onBeforeUnmount,
  ref,
  toRaw,
  type Component,
  type Ref,
  type VNode,
  type WritableComputedRef,
} from 'vue'
import type { AnyComponent, LayerBound, LayerBoundNode } from '@/types'
import { toValue } from '@/compat/polyfill'
import { LayerNoContainer } from '@/shared/layer-no-container'
import { markLayerContent } from '@/shared/layer-content'
import {
  resolveDynamicComponent,
  toPlatformSlots,
  toPlatformVNodeData,
} from './platform'

const { h, Teleport } = Vue

function useParkingElement(): HTMLUnknownElement {
  const el = document.createElement('layer-content-parking')
  el.style.display = 'none'
  document.body.appendChild(el)
  onBeforeUnmount(() => el.remove())
  return el
}

/** Anchor when present; otherwise hidden parking so Teleport never uses disabled/in-place. */
function useContentPlacement(
  bound: Ref<LayerBound>,
  visible: Ref<boolean>,
): WritableComputedRef<HTMLUnknownElement | undefined> {
  const anchor = ref<HTMLUnknownElement | null>(null)
  const parking = useParkingElement()
  const container = computed(() => toValue(bound).container?.component)
  const active = ref<AnyComponent | null>(null)

  return computed({
    get: () => {
      if (!active.value) return
      return anchor.value ?? (visible.value ? parking : undefined)
    },
    set: (el) => {
      anchor.value = el as HTMLUnknownElement | null
      const same = toRaw(active.value) === toRaw(container.value)
      active.value = !el && same ? null : container.value ?? null
    },
  })
}

function createLayerViewContentVNode({
  key,
  content,
}: {
  key: string | undefined
  content: LayerBoundNode | undefined
}) {
  if (!content) return null
  const marked = markLayerContent(
    {
      ...content.props,
      key,
    },
    content.slots,
  )
  return h(
    resolveDynamicComponent(content.component) as Component,
    toPlatformVNodeData(marked.props),
    toPlatformSlots(marked.slots),
  )
}

/** Teleport + parking tree (D0.2). */
function createLayerViewVNode({
  container,
  content,
  contentId,
  refContentTo,
}: LayerBound & {
  contentId?: string
  refContentTo?: Ref<HTMLUnknownElement | undefined | null>
}): VNode | (VNode | null)[] | null {
  if (!container?.component) return null

  const noContainer = container.component === LayerNoContainer
  const containerSlots = toPlatformSlots({
    ...container.slots,
    default: () =>
      h('layer-content-to', {
        ref: (el: unknown) => {
          if (refContentTo) refContentTo.value = el as HTMLUnknownElement
        },
        style: { display: 'contents' },
      }),
  })

  return [
    h(
      resolveDynamicComponent(container.component) as Component,
      noContainer
        ? {}
        : toPlatformVNodeData(container.props as Record<string | symbol, unknown>),
      containerSlots,
    ),
    refContentTo?.value
      ? h(Teleport as never, { to: refContentTo.value }, [
          createLayerViewContentVNode({
            key: contentId,
            content:
              noContainer && content
                ? {
                    ...content,
                    props: {
                      ...container.props,
                      ...content.props,
                    },
                  }
                : content,
          }),
        ])
      : null,
  ]
}

/**
 * Setup-time: parking/anchor + Teleport tree. Call once in `LayerView` setup.
 */
export function useLayerViewRender(
  bound: Ref<LayerBound>,
  visible: Ref<boolean>,
): (contentId?: string) => VNode | (VNode | null)[] | null {
  const refContentTo = useContentPlacement(bound, visible)
  return (contentId) => {
    const { container, content } = bound.value
    return createLayerViewVNode({
      container,
      content,
      contentId: content ? contentId : undefined,
      refContentTo,
    })
  }
}
