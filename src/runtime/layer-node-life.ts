import { ref } from 'vue'
import type { LayerProps } from '@/types/config'
import { ON_LIFE_CLAIM } from '@/compat'
import { type AnyFn, withFinally } from '@/shared/with-finally'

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

    const toProps = (props: LayerProps): LayerProps => {
      const prevRef = props.ref
      const prevClaim = props[ON_LIFE_CLAIM] as AnyFn | undefined
      return {
        ...props,
        ref: (el: unknown) => {
          // Stale unmount null from a previous generation must not clear the live ref.
          if (el == null && bag.id !== activeId.value) return
          if (typeof prevRef === 'function') {
            ;(prevRef as (el: unknown) => void)(el)
          }
        },
        [ON_LIFE_CLAIM]: withFinally(prevClaim, claim),
      }
    }

    return {
      get expired() {
        return bag.id !== activeId.value
      },
      toProps,
    }
  }

  return { bind }
}
