import type { Component, VNode } from 'vue'
import type { LayerHost } from '@/types/instance'

export type { LayerHost }

type CompatSlotRender = (...args: never[]) => VNode | VNode[] | null

/**
 * Canonical library `h`: Vue 3-shaped flat props + slots map or default slot.
 * Vue 2 converts inside platform `h`; Vue 3 is native `h`.
 */
export type CompatH = (
  type: string | Component,
  props?: Record<string | symbol, unknown> | null,
  children?:
    | CompatSlotRender
    | Record<string, CompatSlotRender | undefined>
    | VNode
    | VNode[]
    | null,
) => VNode

/** Handle from `createPlatformRoot` — call `setup` in the mounted root's setup. */
export interface PlatformRootHandle {
  /** Host baked in at create time (for remount-when-host-changes). */
  readonly host: LayerHost | null
  setup: () => void
  mount: (el: Element) => void
  unmount: () => void
}
