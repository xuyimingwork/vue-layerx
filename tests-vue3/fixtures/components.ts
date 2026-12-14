import { defineComponent, h } from 'vue'
import { defineLayer, type LayerConfigContainer } from 'vue-layerx'
import Content from './content.vue'

export { default as Container } from './container.vue'
export { default as ToggleDefaultSlotContainer } from './toggle-default-slot-container.vue'
export { default as ToggleDefaultSlotDrawerContainer } from './toggle-default-slot-drawer.vue'
export { default as Content } from './content.vue'
export { default as DefineLayerFooterContent } from './define-layer-footer-content.vue'
export { default as HiddenKeepsDefaultSlot } from './hidden-keeps-default-slot.vue'
export { default as MarkerContentA } from './marker-content-a.vue'
export { default as MarkerContentB } from './marker-content-b.vue'
export { default as MarkerContainerA } from './marker-container-a.vue'
export { default as MarkerContainerB } from './marker-container-b.vue'
export { default as InjectProbeContainer } from './inject-probe-container.vue'
export { default as InjectProbeWidget } from './inject-probe-widget.vue'
export { default as RouterProbeContainer } from './router-probe-container.vue'
export { default as RouterProbeWidget } from './router-probe-widget.vue'
export { ContainerInjectKey, TemplateInjectKey } from './keys'
export { queryBodyDialog, queryAllBodyDialogs } from './queries'

/** Content whose `defineLayer` config is chosen by the caller. */
export function makeContentWithDefineLayer(config: LayerConfigContainer = {}) {
  return defineComponent({
    name: 'DefineLayerContent',
    inheritAttrs: false,
    props: { message: String, mode: String },
    emits: ['done', 'cancel'],
    setup(props, { emit }) {
      defineLayer(config)
      return () =>
        h(Content, {
          message: props.message,
          onDone: () => emit('done'),
          onCancel: () => emit('cancel'),
        })
    },
  })
}
