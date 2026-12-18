import { computed, provide, type InjectionKey } from 'vue'
import { toFragmentFromContainer } from '@/config/fragment'
import type { LayerConfigContainer } from '@/types'
import type {
  LayerDefineProvider,
  LayerViewStoreWithTemplate,
} from '@/types/store'
import {
  getSetupInstance,
  isLayerContent,
  toValue,
  type MaybeRefOrGetter,
} from '@/compat'
import { warn } from '@/shared/warn'

/** Inject key for define-tier hosts; consumers request capabilities via the provider. */
export const LAYER_DEFINE_KEY: InjectionKey<LayerDefineProvider> =
  Symbol('vue-layerx:layer-define') as InjectionKey<LayerDefineProvider>

/**
 * Provide `LAYER_DEFINE_KEY` so `defineLayer` / creator `LayerTemplate` write into
 * the given define-tier store. Shared by LayerView and createLayerLink.
 */
export function provideLayerDefine(defineStore: LayerViewStoreWithTemplate) {
  const defined = new WeakSet<object>()

  provide(LAYER_DEFINE_KEY, {
    define(source: MaybeRefOrGetter<LayerConfigContainer>) {
      if (!isLayerContent()) return null
      const instance = getSetupInstance()
      if (!instance) return null

      if (defined.has(instance)) {
        warn(
          'defineLayer() called more than once in the same setup; latter wins',
        )
      } else {
        defined.add(instance)
      }

      // Slot keying / LayerSlotFragment lives in store.setup (generation id).
      const { template } = defineStore.setup(
        computed(() => toFragmentFromContainer(toValue(source))),
      )

      return {
        template({ name, render }) {
          return template({
            name,
            side: 'container',
            render,
          })
        },
      }
    },
  })
}
