import { isVue2 } from '@/compat'
import { useLayerViewRender as useLayerViewRenderVue2 } from './vue2/use-layer-view-render'
import { useLayerViewRender as useLayerViewRenderVue3 } from './vue3/use-layer-view-render'

/** Nested tree on Vue 2; Teleport + parking on Vue 3. Bound once at module load. */
export const useLayerViewRender = isVue2
  ? useLayerViewRenderVue2
  : useLayerViewRenderVue3
