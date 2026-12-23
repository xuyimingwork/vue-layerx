import type { Component, VNode } from 'vue'

type CompatSlotRender = (...args: never[]) => VNode | VNode[] | null

/**
 * Canonical library `h`: Vue 3-shaped flat props + slots map or default slot.
 * Vue 2 converts inside vnode `h`; Vue 3 is native `h`.
 */
export type CompatH = (
  type: string | Component | VNode,
  props?: Record<string | symbol, unknown> | null,
  children?:
    | CompatSlotRender
    | Record<string, CompatSlotRender | undefined>
    | VNode
    | Array<VNode | null>
    | null,
) => VNode
