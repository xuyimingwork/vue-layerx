import { isVue2 } from '@/compat'
import { useNestedLayerViewRender } from './nested'
import { useTeleportLayerViewRender } from './teleport'

/** Nested tree on Vue 2; Teleport + parking on Vue 3. Bound once at module load. */
export const useLayerViewRender = isVue2
  ? useNestedLayerViewRender
  : useTeleportLayerViewRender
