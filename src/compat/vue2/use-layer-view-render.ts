import { h, type Component, type Ref, type VNode, getCurrentInstance } from 'vue'
import type { LayerBound, LayerBoundNode } from '@/types'
import { LayerNoContainer } from '@/shared/layer-no-container'
import { markLayerContent } from '@/shared/layer-content'
import { toPlatformSlots, toPlatformVNodeData } from './platform'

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
    return createContentVNode({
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
    ? createContentVNode({ key: contentId, content })
    : null

  return h(resolveDynamicComponent(container.component) as Component, {
    ...toPlatformVNodeData(container.props as Record<string | symbol, unknown>),
    ...toPlatformSlots({
      ...container.slots,
      default: () => contentVNode as VNode,
    }),
  })
}

function createContentVNode({
  key,
  content,
}: {
  key: string | undefined
  content: LayerBoundNode
}) {
  const marked = markLayerContent(
    {
      ...content.props,
      key,
    },
    content.slots,
  )
  return h(resolveDynamicComponent(content.component) as Component, {
    ...toPlatformVNodeData(marked.props),
    ...toPlatformSlots(marked.slots),
  })
}

/**
 * Setup-time: nested container/content tree (no Teleport / parking).
 * Same signature as Vue 3 so `LayerView` calls one compat export.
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

const camelizeRE = /-(\w)/g
const camelize = (str: string) =>
  str.replace(camelizeRE, (_, c: string) => c.toUpperCase())
const capitalize = (str: string) =>
  str.charAt(0).toUpperCase() + str.slice(1)

function resolveDynamicComponent(comp: unknown): any {
  if (typeof comp !== 'string') return comp

  const vm = (getCurrentInstance() as any)?.proxy
  // Globals live on this object's prototype, so a truthy local map is enough.
  const assets = vm?.$options?.components

  if (assets) {
    const camelized = camelize(comp)
    const res = assets[comp] || assets[camelized] || assets[capitalize(camelized)]
    if (res) return res
  }

  return comp
}

