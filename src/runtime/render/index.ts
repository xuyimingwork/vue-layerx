import { isVue2 } from '@/compat'
import { useLayerViewRender as useNestedLayerViewRender } from './nested/use-layer-view-render'
import { useLayerViewRender as useTeleportLayerViewRender } from './teleport/use-layer-view-render'

/** Nested tree on Vue 2; Teleport + parking on Vue 3. Bound once at module load. */
export const useLayerViewRender = isVue2
  ? useNestedLayerViewRender
  : useTeleportLayerViewRender
