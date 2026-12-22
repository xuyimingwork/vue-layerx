import * as Vue from 'vue'
import {
  getCurrentInstance,
  h as createElement,
  useAttrs as _useAttrs,
  type Component,
  type VNode,
} from 'vue'
import type { LayerHost } from '@/compat/types'
import type { MaybeRefOrGetter } from '@/types/instance'
import { fromOn, isOn, toOn } from '@/shared/utils'

/** D0.19 inverse: `useListeners` is Vue 2.7-only; read it from the namespace. */
const { useListeners } = Vue as unknown as {
  useListeners: () => Record<string, unknown>
}

/** Aligns with Vue 3 `modelValue`: Vue 2.7 default v-model is `value` + `input`. */
export const DEFAULT_CONTAINER_MODEL = 'value' as const

/** Flat prop → Vue 2 `hook:created` (fires before mount/ref; ahead of old unmount). */
export const ON_LIFE_CLAIM = 'onHook:created' as const

/** Multi-child shell tag; keep Vue from treating it as an unknown component. */
const LAYER_FRAGMENT_TAG = 'layer-fragment'

function ensureIgnoredElements(): void {
  const mod = Vue as unknown as {
    default?: { config?: { ignoredElements?: (string | RegExp)[] } }
    config?: { ignoredElements?: (string | RegExp)[] }
  }
  const config = (mod.default ?? mod).config
  if (!config) return
  const ignored = config.ignoredElements ?? (config.ignoredElements = [])
  if (ignored.includes(LAYER_FRAGMENT_TAG)) return
  ignored.push(LAYER_FRAGMENT_TAG)
}

/**
 * Flat listener prop for container v-model (Vue 2.7).
 * Default `value` → `onInput`; otherwise `onUpdate:${model}`.
 */
export function toModelUpdateProp(model: string): string {
  if (model === 'value') return toOn('input')
  return toOn(`update:${model}`)
}

type PlatformData = {
  key?: unknown
  ref?: unknown
  props?: Record<string, unknown>
  on?: Record<string, unknown>
  attrs?: Record<string, unknown>
} & Record<string | symbol, unknown>

/**
 * Convert Vue 3 flat props (onXxx / onUpdate:x) to Vue 2.7 h() data.
 * Does NOT remap value→input (already expressed as onInput via D0.20).
 */
export function toPlatformVNodeData(flat: Record<string | symbol, unknown>): PlatformData {
  const attrs: Record<string, unknown> = {}
  const on: Record<string, unknown> = {}
  const data: PlatformData = { attrs, on }
  let hasOn = false

  for (const key of Reflect.ownKeys(flat)) {
    const value = flat[key]
    if (typeof key === 'symbol') {
      data[key] = value
      continue
    }
    if (key === 'key') {
      data.key = value
      continue
    }
    if (key === 'ref') {
      data.ref = value
      continue
    }
    if (key === 'class' || key === 'style') {
      data[key] = value
      continue
    }
    if (isOn(key)) {
      on[fromOn(key)] = value
      hasOn = true
      continue
    }
    attrs[key] = value
  }

  if (!hasOn) delete data.on
  if (Object.keys(attrs).length === 0) delete data.attrs
  return data
}

type SlotRender = (...args: never[]) => VNode | VNode[] | null
type SlotMap = Record<string, SlotRender | undefined>

/**
 * Canonical `h(type, flatProps?, slots | defaultSlot?)`.
 * Converts Vue 3-shaped props/slots to Vue 2.7 `h()` data (`on` / `attrs` / `scopedSlots`).
 */
export function h(
  type: Component | string,
  props?: Record<string | symbol, unknown> | null,
  children?: SlotMap | SlotRender | null,
): VNode {
  const data = toPlatformVNodeData(props ?? {})
  if (typeof children === 'function') {
    Object.assign(data, toPlatformSlots({ default: children }))
  } else if (children && !Array.isArray(children)) {
    Object.assign(data, toPlatformSlots(children))
  }
  return createElement(type as Component, data)
}

/**
 * Component render must be a single root on Vue 2 (no Fragment).
 * Multiple slot children → `<layer-fragment style="display:contents">`
 * (same custom-element + contents pattern as Vue 3 `layer-content-to`).
 */
export function toComponentRoot(
  nodes: VNode | VNode[] | null | undefined,
): VNode | null {
  if (nodes == null) return null
  if (!Array.isArray(nodes)) return nodes
  if (nodes.length === 0) return null
  if (nodes.length === 1) return nodes[0] ?? null
  ensureIgnoredElements()
  return createElement(LAYER_FRAGMENT_TAG, { style: { display: 'contents' } }, nodes)
}

/** Vue 2.7: function-slot map → scopedSlots (omit when empty so h() data stays clean). */
export function toPlatformSlots(
  slots: Record<string, ((...args: never[]) => VNode | VNode[] | null) | undefined>,
): { scopedSlots?: Record<string, ((...args: never[]) => VNode | VNode[] | null) & { proxy?: boolean }> } {
  const scopedSlots: Record<
    string,
    ((...args: never[]) => VNode | VNode[] | null) & { proxy?: boolean }
  > = {}
  for (const [name, render] of Object.entries(slots)) {
    if (!render) continue
    // Vue 2.6+: `proxy: true` reverse-proxies onto `$slots` so Element UI
    // `v-if="$slots.footer"` sees named slots passed only via scopedSlots.
    const fn = ((...args: never[]) => render(...args)) as ((
      ...args: never[]
    ) => VNode | VNode[] | null) & { proxy?: boolean }
    fn.proxy = true
    scopedSlots[name] = fn
  }
  if (Object.keys(scopedSlots).length === 0) return {}
  return { scopedSlots }
}

/**
 * Host `$options.components`, returned by reference.
 * Global components live on that object's prototype.
 */
export function getHostComponents(
  host: LayerHost | null,
): Record<string, Component> | undefined {
  if (!host) return
  return (host as { $options?: { components?: Record<string, Component> } }).$options?.components
}

const camelizeRE = /-(\w)/g
const camelize = (str: string) =>
  str.replace(camelizeRE, (_, c: string) => c.toUpperCase())
const capitalize = (str: string) =>
  str.charAt(0).toUpperCase() + str.slice(1)

/**
 * Resolve a string component name from the rendering instance's local registry.
 * Non-strings pass through. Vue 2.7 has no `resolveDynamicComponent` export.
 */
export function resolveDynamicComponent(comp: unknown): Component {
  if (typeof comp !== 'string') return comp as Component

  const vm = (
    getCurrentInstance() as {
      proxy?: { $options?: { components?: Record<string, Component> } }
    } | null
  )?.proxy
  // Globals live on this object's prototype, so a truthy local map is enough.
  const assets = vm?.$options?.components

  if (assets) {
    const camelized = camelize(comp)
    const res =
      assets[comp] || assets[camelized] || assets[capitalize(camelized)]
    if (res) return res
  }

  return comp as unknown as Component
}

/**
 * Setup-time fallthrough as Vue 3 flat props (attrs + `onXxx`).
 * Vue 2.7 attrs / listeners proxies are live, but the merged object is a
 * snapshot — return a getter so render can `toValue` a fresh one.
 * Call during setup; unwrap in render.
 */
export function useAttrs(): MaybeRefOrGetter<Record<string | symbol, unknown>> {
  const attrs = _useAttrs() as Record<string | symbol, unknown>
  const listeners = useListeners()
  return () => {
    const on: Record<string, unknown> = {}
    for (const [event, handler] of Object.entries(listeners)) {
      on[toOn(event)] = handler
    }
    return { ...attrs, ...on }
  }
}
