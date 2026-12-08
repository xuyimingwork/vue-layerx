import { ref, type ComponentPublicInstance } from 'vue'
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
  const activeId = ref(0)

  const bind = (): LayerNodeLife => {
    const bag = { id: activeId.value }

    const claim = () => {
      activeId.value += 1
      bag.id = activeId.value
    }

    const toProps = (props: LayerProps): LayerProps => ({
      ...props,
      ref: (el: ComponentPublicInstance | null) => {
        // Stale unmount null from a previous generation must not clear the live ref.
        if (el == null && bag.id !== activeId.value) return
        props.ref?.(el)
      },
      // Claim first so this generation is active before any user hook runs.
      [ON_LIFE_CLAIM]: (...args: unknown[]) => {
        claim()
        ;(props[ON_LIFE_CLAIM] as ((...args: unknown[]) => unknown) | undefined)?.(
          ...args,
        )
      },
    })

    return {
      get expired() {
        return bag.id !== activeId.value
      },
      toProps,
    }
  }

  return { bind }
}
