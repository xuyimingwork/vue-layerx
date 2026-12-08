import type { ComponentPublicInstance } from 'vue'
import type { LayerProps } from '@/types/config'
import { ON_LIFE_CLAIM } from '@/compat'

/**
 * One generation bag for a layer node (container or content).
 * `bind()` captures a bag; claim (via toProps created hook) advances
 * activeId onto that bag only — older binds stay expired.
 */
export type LayerNodeLife = {
  readonly expired: boolean
  toProps: (props: LayerProps) => LayerProps
}

/**
 * Per-node generation tracker. Call once per side (container / content).
 */
export function useLayerNodeLife(): { bind: () => LayerNodeLife } {
  let activeId = 0

  return {
    bind(): LayerNodeLife {
      // Snapshot current generation; claim later joins a new activeId.
      let bindId = activeId

      return {
        get expired() {
          return bindId !== activeId
        },
        toProps(props) {
          return {
            ...props,
            // Claim first so this generation is active before any user hook runs.
            [ON_LIFE_CLAIM]: (...args: unknown[]) => {
              bindId = ++activeId
              ;(props[ON_LIFE_CLAIM] as
                | ((...args: unknown[]) => unknown)
                | undefined)?.(...args)
            },
            ref: (el: ComponentPublicInstance | null) => {
              // Stale unmount null from a previous generation must not clear the live ref.
              if (el == null && bindId !== activeId) return
              props.ref?.(el)
            }
          }
        },
      }
    },
  }
}
