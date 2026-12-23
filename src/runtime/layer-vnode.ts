import type { Component, VNode } from 'vue'
import type { LayerBoundNode } from '@/types'
import { h, resolveDynamicComponent } from '@/compat'
import { markLayerContent } from '@/shared/layer-content'

/** Bound fields → vnode. Resolves string component names from the rendering instance. */
export function createLayerVNode(
  component: LayerBoundNode['component'],
  props: LayerBoundNode['props'],
  slots: LayerBoundNode['slots'],
): VNode {
  return h(
    resolveDynamicComponent(component) as Component,
    props as Record<string | symbol, unknown>,
    slots,
  )
}

/** Content root: same as `createLayerVNode`, plus the `defineLayer` slot mark. */
export function createLayerContentVNode(
  component: LayerBoundNode['component'],
  props: LayerBoundNode['props'],
  slots: LayerBoundNode['slots'],
): VNode {
  return createLayerVNode(component, props, markLayerContent(slots))
}
