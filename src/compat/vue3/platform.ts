import * as Vue from 'vue'
import type { Component, VNode } from 'vue'
import type { LayerHost } from '@/compat/types'
import { toOn } from '@/shared/utils'

/** D0.19: `resolveDynamicComponent` is Vue 3-only; read it from the namespace. */
const { h, resolveDynamicComponent, useAttrs } = Vue
export { h, resolveDynamicComponent, useAttrs }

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
  return toOn(`update:${model}`)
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
