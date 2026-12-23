import type { Ref, VNode } from 'vue'
import type { LayerBound } from '@/types'
import { LayerNoContainer } from '@/shared/layer-no-container'
import {
  createLayerContentVNode,
  createLayerVNode,
} from '@/runtime/layer-vnode'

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
    return createLayerContentVNode(
      content.component,
      {
        ...container.props,
        ...content.props,
        key: contentId,
      },
      content.slots,
    )
  }

  const contentVNode = content
    ? createLayerContentVNode(
        content.component,
        { ...content.props, key: contentId },
        content.slots,
      )
    : null

  return createLayerVNode(container.component, container.props, {
    ...container.slots,
    default: () => contentVNode as VNode,
  })
}

/**
 * Nested-tree render strategy: container default holds content.
 * Same signature as the Teleport + parking strategy so `LayerView` calls one export.
 */
export function useNestedLayerViewRender(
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
