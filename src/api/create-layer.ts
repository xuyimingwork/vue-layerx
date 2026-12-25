import { computed } from 'vue'
import type {
  AnyComponent,
  LayerConfigCreateOf,
  LayerConfigFragmentCreate,
  LayerConfigUseOf,
  LayerHook,
  LayerInstance,
  PropsOf,
} from '@/types'
import {
  mergeFragment,
  normalizeAdapter,
  toFragmentFromContent,
  toFragmentFromContainer,
} from '@/config/fragment'
import { createLayerInstance } from '@/runtime/layer-instance'
import { toValue, type MaybeRefOrGetter } from '@/compat'

/**
 * Bind a container component (Dialog / Drawer / …) into a reusable `useLayer` factory.
 *
 * Top-level fields in `config` describe the **container** (no top-level `component` —
 * that is the first argument). Optional `content` applies as create-tier content
 * defaults; `adapter` runs after all tiers merge and before render as the final
 * override (not a default). `config` may be plain, ref, getter, or computed.
 *
 * @example
 * ```ts
 * export const useDialog = createLayer(ElDialog, {
 *   props: { width: '480px', appendToBody: true },
 * })
 *
 * const dialog = useDialog(HelloWorld)
 * dialog.open()
 * // or content props sugar:
 * dialog.$open({ title: 'Hi' })
 * ```
 */
export function createLayer<Container extends AnyComponent>(
  Container: Container,
  config: MaybeRefOrGetter<LayerConfigCreateOf<PropsOf<Container>>> = {},
): LayerHook<PropsOf<Container>> {
  type ContainerProps = PropsOf<Container>

  const create = computed((): LayerConfigFragmentCreate => {
    const { adapter, ...containerConfig } = toValue(config)
    return {
      ...mergeFragment(
        toFragmentFromContainer(containerConfig),
        toFragmentFromContainer({ component: Container }),
      ),
      adapter: normalizeAdapter(adapter),
    }
  })

  const useLayer: LayerHook<ContainerProps> = function useLayer(
    Content?: AnyComponent,
    useConfig: MaybeRefOrGetter<LayerConfigUseOf<any, ContainerProps>> = {},
  ): LayerInstance<any, ContainerProps> {
    const use = computed(() =>
      mergeFragment(
        toFragmentFromContent(toValue(useConfig)),
        Content
          ? toFragmentFromContent({ component: Content })
          : undefined,
      ),
    )
    return createLayerInstance({ create, use }) as LayerInstance<
      any,
      ContainerProps
    >
  }

  return useLayer
}
