import {
  isRef,
  markRaw,
  type ComponentPublicInstance,
  type Ref,
} from 'vue'
import type {
  LayerConfigNode,
  LayerConfigNodeContainer,
  LayerConfigNodeContent,
  LayerProps,
  LayerRefCallback,
} from '@/types/config'
import type {
  LayerConfigNodeContainerRaw,
  LayerConfigNodeContentRaw,
  LayerConfigNodeRaw,
  LayerPropsRaw,
} from '@/types/config-raw'
import { mergeCloseOn, normalizeCloseOn } from './close-on'
import { warn } from '@/shared/utils'

/** Normalize props.ref to a callback; unsupported values warn and become undefined. */
export function normalizePropRef(value: unknown): LayerRefCallback | undefined {
  if (typeof value === 'function') {
    return value as LayerRefCallback
  }
  if (isRef(value)) {
    const ref = value as Ref<ComponentPublicInstance | null>
    return (el) => {
      ref.value = el
    }
  }
  if (typeof value === 'string') {
    warn('string ref on layer props is not supported; ignored')
    return undefined
  }
  if (value != null) {
    warn('invalid props.ref value; ignored')
    return undefined
  }
  return undefined
}

/**
 * Copy Raw node → Canonical: markRaw(component) + normalize props.ref.
 * Does not mutate the input.
 */
export function normalizeNode(
  node?: LayerConfigNodeRaw,
): LayerConfigNode | undefined {
  if (!node) return undefined

  const result: LayerConfigNode = {}

  if (node.component !== undefined) {
    // Strings are resolved later via Host / app registry; markRaw only objects.
    result.component =
      typeof node.component === 'string'
        ? node.component
        : markRaw(node.component)
  }
  if (node.props !== undefined) {
    result.props = normalizeProps(node.props)
  }
  if (node.slots !== undefined) {
    result.slots = { ...node.slots }
  }

  return result
}

export function normalizeNodeContainer(
  node?: LayerConfigNodeContainerRaw,
): LayerConfigNodeContainer | undefined {
  const result = normalizeNode(node) as LayerConfigNodeContainer | undefined
  if (!result) return undefined
  if (node?.model !== undefined) result.model = node.model
  return result
}

export function normalizeNodeContent(
  node?: LayerConfigNodeContentRaw,
): LayerConfigNodeContent | undefined {
  const result = normalizeNode(node) as LayerConfigNodeContent | undefined
  if (!result) return undefined
  const closeOn = normalizeCloseOn(node?.closeOn)
  if (closeOn !== undefined) result.closeOn = closeOn
  return result
}

function normalizeProps(props: LayerPropsRaw): LayerProps {
  const result: LayerProps = { ...props } as any
  if (props.ref !== undefined) {
    const ref = normalizePropRef(props.ref)
    if (ref !== undefined) result.ref = ref
    else delete result.ref
  }
  return result
}

function composePropRef(prev: unknown, next: unknown): LayerRefCallback | undefined {
  const prevFn = normalizePropRef(prev)
  const nextFn = normalizePropRef(next)
  if (!prevFn) return nextFn
  if (!nextFn) return prevFn
  return (el: ComponentPublicInstance | null) => {
    prevFn(el)
    nextFn(el)
  }
}

export function mergeProps(
  ...sources: (LayerProps | LayerPropsRaw | undefined)[]
): LayerProps {
  const result: LayerProps = {}
  for (const source of sources) {
    if (!source) continue
    for (const [key, value] of Object.entries(source)) {
      if (key === 'ref') {
        result.ref = composePropRef(result.ref, value)
      } else {
        result[key] = value
      }
    }
  }
  return result
}

/**
 * Fold node sources left→right (later wins). Base fields always merge;
 * `each` runs per source after base fields for subtype fields (model / closeOn).
 */
export function mergeNode<T extends LayerConfigNode>(
  sources: (T | undefined)[],
  each?: (acc: T, source: T) => void,
): T {
  const acc = {} as T
  for (const source of sources) {
    if (!source) continue
    if (source.component !== undefined) acc.component = source.component
    acc.props = mergeProps(acc.props, source.props)
    acc.slots = { ...acc.slots, ...source.slots }
    each?.(acc, source)
  }
  if (!acc.props || Object.keys(acc.props).length === 0) delete acc.props
  if (!acc.slots || Object.keys(acc.slots).length === 0) delete acc.slots
  return acc
}

export function mergeNodeContainer(
  ...sources: (LayerConfigNodeContainer | undefined)[]
): LayerConfigNodeContainer {
  return mergeNode(sources, (acc, source) => {
    if (source.model !== undefined) acc.model = source.model
  })
}

export function mergeNodeContent(
  ...sources: (LayerConfigNodeContent | undefined)[]
): LayerConfigNodeContent {
  const acc = mergeNode(sources, (acc, source) => {
    acc.closeOn = mergeCloseOn(acc.closeOn, source.closeOn)
  })
  if (acc.closeOn === undefined) delete acc.closeOn
  return acc
}
