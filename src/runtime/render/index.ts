import { isVue2 } from '@/compat'
import { useLayerViewRender as useNestedLayerViewRender } from './nested'
import { useLayerViewRender as useTeleportLayerViewRender } from './teleport'

/** Nested tree on Vue 2; Teleport + parking on Vue 3. Bound once at module load. */
export const useLayerViewRender = isVue2
  ? useNestedLayerViewRender
  : useTeleportLayerViewRender
