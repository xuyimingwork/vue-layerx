import * as Vue from 'vue'
import type { VNode } from 'vue'
import { toOn } from '@/shared/utils'

/** D0.19: `resolveDynamicComponent` is Vue 3-only; read it from the namespace. */
const { h, resolveDynamicComponent, useAttrs } = Vue
export { h, resolveDynamicComponent, useAttrs }

export const DEFAULT_CONTAINER_MODEL = 'modelValue' as const

/** Vue 3: claim node life on vnode beforeMount (no hook:created listeners). */
export const ON_LIFE_CLAIM = 'onVnodeBeforeMount' as const

/** Vue 3 allows Fragment roots; passthrough as-is. */
export function normalizeComponentRoot(
  nodes: VNode | VNode[] | null | undefined,
): VNode | VNode[] | null {
  return nodes ?? null
}

/** Flat listener prop for container v-model (Vue 3): `onUpdate:${model}`. */
export function toModelUpdateProp(model: string): string {
  return toOn(`update:${model}`)
}
