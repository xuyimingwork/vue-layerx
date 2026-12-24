import type { Component, VNode } from 'vue'
import type { AnyComponent, LayerProps, LayerSlotRender } from '@/types'
import { h, resolveDynamicComponent } from '@/compat'
import { markLayerContent } from '@/shared/layer-content'

/** Component, registered name, or an existing VNode (`h` clones it on Vue 3). */
export type LayerVNodeAs = AnyComponent | VNode

type LayerVNodeSlots = Record<string, LayerSlotRender | undefined>

/** Bound fields → vnode. Resolves string component names from the rendering instance. */
export function createLayerVNode(
  component: LayerVNodeAs,
  props?: LayerProps,
  slots?: LayerVNodeSlots,
): VNode {
  return h(
    resolveDynamicComponent(component) as Component | VNode,
    props as Record<string | symbol, unknown> | undefined,
    slots,
  )
}

/** Content root: same as `createLayerVNode`, plus the `defineLayer` slot mark. */
export function createLayerContentVNode(
  component: LayerVNodeAs,
  props?: LayerProps,
  slots?: LayerVNodeSlots,
): VNode {
  return createLayerVNode(component, props, markLayerContent(slots))
}
