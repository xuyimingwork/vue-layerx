import type { LayerHost } from '@/types/instance'

export type { LayerHost }

/** Handle from `createHostRoot` — call `setup` in the mounted root's setup. */
export interface HostRootHandle {
  /** Host baked in at create time (for remount-when-host-changes). */
  readonly host: LayerHost | null
  setup: () => void
  mount: (el: Element) => void
  unmount: () => void
}
