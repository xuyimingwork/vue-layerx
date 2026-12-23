import type { Component, Ref, VNode } from 'vue'
import type { LayerBound, LayerBoundNode } from '@/types'
import { LayerNoContainer } from '@/shared/layer-no-container'
import { markLayerContent } from '@/shared/layer-content'
import { h, resolveDynamicComponent } from '@/compat/vue2/platform'

function createLayerContentVNode({
  key,
  content,
}: {
  key: string | undefined
  content: LayerBoundNode
}) {
  return h(
    resolveDynamicComponent(content.component) as Component,
    {
      ...content.props,
      key,
    },
    markLayerContent(content.slots),
  )
}

/** Nested tree: container default holds content (D0.2). NoContainer → flat + full projection (D0.5). */
function createLayerViewVNode({
  container,
  content,
  contentId,
}: LayerBound & { contentId?: string }): VNode | null {
  if (!container?.component) return null

  const noContainer = container.component === LayerNoContainer

  if (noContainer) {
    if (!content) return null
    return createLayerContentVNode({
      key: contentId,
      content: {
        ...content,
        props: {
          ...container.props,
          ...content.props,
        },
      },
    })
  }

  const contentVNode = content
    ? createLayerContentVNode({ key: contentId, content })
    : null

  return h(
    resolveDynamicComponent(container.component) as Component,
    container.props as Record<string | symbol, unknown>,
    {
      ...container.slots,
      default: () => contentVNode as VNode,
    },
  )
}

/**
 * Vue 2 render strategy: nested container/content tree (no Teleport / parking).
 * Same signature as the Vue 3 Teleport + parking strategy so `LayerView` calls one export.
 */
export function useLayerViewRender(
  bound: Ref<LayerBound>,
  _visible: Ref<boolean>,
): (contentId?: string) => VNode | null {
  return (contentId) => {
    const { container, content } = bound.value
    return createLayerViewVNode({
      container,
      content,
      contentId: content ? contentId : undefined,
    })
  }
}
