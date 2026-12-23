import type { VNode } from 'vue'

/** Content-root mark (ADR 0016): noop slot `VUE_LAYERX_CONTENT`. */
export const VUE_LAYERX_CONTENT = 'VUE_LAYERX_CONTENT'

type ContentSlots = Record<
  string,
  ((...args: never[]) => VNode | VNode[] | null) | undefined
>

/** Inject noop slot `VUE_LAYERX_CONTENT`. Props pass through unchanged. */
export function markLayerContent(
  props: Record<string | symbol, unknown>,
  slots: ContentSlots = {},
) {
  return {
    props,
    slots: { ...slots, [VUE_LAYERX_CONTENT]: () => null },
  }
}

/**
 * Content-root detection: the reserved slot is present.
 * Pass `useSlots()` from the content root `setup`.
 */
export function isLayerContent(slots: Record<string, unknown>) {
  return !!slots[VUE_LAYERX_CONTENT]
}
