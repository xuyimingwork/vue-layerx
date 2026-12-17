import { useAttrs, useSlots, type VNode } from 'vue'

/** Content-root mark (ADR 0016): prop ∩ noop slot. */
export const VUE_LAYERX_CONTENT = 'VUE_LAYERX_CONTENT'

type ContentSlots = Record<
  string,
  ((...args: never[]) => VNode | VNode[] | null) | undefined
>

/** Inject `VUE_LAYERX_CONTENT` on props and as a noop slot. */
export function markLayerContent(
  props: Record<string | symbol, unknown>,
  slots: ContentSlots = {},
) {
  return {
    props: { ...props, [VUE_LAYERX_CONTENT]: true },
    slots: { ...slots, [VUE_LAYERX_CONTENT]: () => null },
  }
}

/**
 * Setup-only: `useAttrs` ∩ `useSlots` both carry the mark.
 * Attrs only — declaring `VUE_LAYERX_CONTENT` as a prop makes detection fail (ADR 0016).
 */
export function isLayerContent() {
  return (
    !!(useAttrs() as Record<string, unknown>)[VUE_LAYERX_CONTENT] &&
    !!(useSlots() as Record<string, unknown>)[VUE_LAYERX_CONTENT]
  )
}
