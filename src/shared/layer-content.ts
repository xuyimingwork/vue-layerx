import type { VNode } from 'vue'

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
 * `props` ∩ `slots` both carry the mark.
 * Pass the content root fallthrough bag (`useAttrs()`): undeclared
 * `VUE_LAYERX_CONTENT` lives there. Declaring it as a prop leaves that bag
 * without the key, so detection fails (ADR 0016).
 */
export function isLayerContent(
  props: Record<string, unknown>,
  slots: Record<string, unknown>,
) {
  return !!props[VUE_LAYERX_CONTENT] && !!slots[VUE_LAYERX_CONTENT]
}
