import type { Component, VNode } from 'vue'
import type { LayerHost } from '@/compat/types'
import { LAYER_CONTENT } from '@/shared/layer-content'

export { h } from 'vue'

export const DEFAULT_CONTAINER_MODEL = 'modelValue' as const

/** Vue 3: claim node life on vnode beforeMount (no hook:created listeners). */
export const ON_LIFE_CLAIM = 'onVnodeBeforeMount' as const

/** Vue 3 allows Fragment roots; passthrough as-is. */
export function toComponentRoot(
  nodes: VNode | VNode[] | null | undefined,
): VNode | VNode[] | null {
  return nodes ?? null
}

/** Flat listener prop for container v-model (Vue 3): `onUpdate:${model}`. */
export function toModelUpdateProp(model: string): string {
  return `onUpdate:${model}`
}

/**
 * Vue 3: flat props are already h()-ready (identity).
 * Slots stay as a children object.
 */
export function toPlatformVNodeData(
  flat: Record<string | symbol, unknown>,
): Record<string | symbol, unknown> {
  return flat
}

export function toPlatformSlots(
  slots: Record<string, ((...args: never[]) => VNode | VNode[] | null) | undefined>,
): Record<string, ((...args: never[]) => VNode | VNode[] | null) | undefined> {
  return slots
}

export function markLayerContent(
  props: Record<string | symbol, unknown>,
): Record<string | symbol, unknown> {
  return { ...props, [LAYER_CONTENT]: true }
}

export function isLayerContent(
  instance: object | null | undefined,
): instance is object {
  if (!instance) return false
  const vnodeProps = (instance as { vnode?: { props?: Record<PropertyKey, unknown> } }).vnode
    ?.props
  return vnodeProps?.[LAYER_CONTENT] === true
}

/**
 * Local components on the host internal instance. Globals stay on `appContext`.
 *
 * Vue 3 does not put the rendering component in its own `components` map.
 * Copy it under `name`, or SFC `__name` when `name` is absent, without
 * mutating the original map. No name → that map, unchanged.
 */
export function getHostComponents(
  host: LayerHost | null,
): Record<string, Component> | undefined {
  if (!host) return
  const { components, type } = host as {
    components?: Record<string, Component> | null
    type?: { name?: string; __name?: string } | null
  }
  const local = components || undefined
  const name = type?.name || type?.__name
  if (!type || !name) return local
  return { ...local, [name]: type as Component }
}
