import {
  defineComponent,
  getCurrentInstance,
  h,
  inject,
  onMounted,
  type InjectionKey,
} from 'vue'
import { defineLayer, LayerTemplate, createLayer } from 'vue-layerx'
import type { LayerConfigContainer } from 'vue-layerx'
import type { LayerInstance } from 'vue-layerx'

export const Container = defineComponent({
  name: 'Container',
  props: { modelValue: Boolean, title: String, width: String },
  emits: ['update:modelValue'],
  setup(props, { slots }) {
    return () =>
      props.modelValue
        ? h('motion-dialog', { 'data-title': props.title, 'data-width': props.width }, [
            slots.default?.(),
            slots.footer?.(),
          ])
        : null
  },
})

/** Container that surfaces host inject for bindHost context tests. */
export function makeInjectProbeContainer(key: InjectionKey<string> | string, markerClass = 'container-inject') {
  return defineComponent({
    name: 'InjectProbeContainer',
    props: { modelValue: Boolean },
    emits: ['update:modelValue'],
    setup(props, { slots }) {
      const value = inject(key, 'missing')
      return () =>
        props.modelValue
          ? h('motion-dialog', {}, [
              h('span', { class: markerClass }, value),
              slots.default?.(),
              slots.footer?.(),
            ])
          : null
    },
  })
}

/** Container that surfaces host `$router` for bindHost context tests. */
export function makeRouterProbeContainer(markerClass = 'container-router') {
  return defineComponent({
    name: 'RouterProbeContainer',
    props: { modelValue: Boolean },
    emits: ['update:modelValue'],
    setup(props, { slots }) {
      const router = getCurrentInstance()?.appContext.config.globalProperties.$router as
        | { currentRoute?: { path?: string } }
        | undefined
      const path = router?.currentRoute?.path ?? 'missing'
      return () =>
        props.modelValue
          ? h('motion-dialog', {}, [
              h('span', { class: markerClass }, path),
              slots.default?.(),
              slots.footer?.(),
            ])
          : null
    },
  })
}

/** Footer child used inside LayerTemplate for bindHost context probes. */
export function makeInjectProbeWidget(key: InjectionKey<string> | string, markerClass = 'template-inject') {
  return defineComponent({
    name: 'InjectProbeWidget',
    setup() {
      const value = inject(key, 'missing')
      return () => h('span', { class: markerClass }, value)
    },
  })
}

export function makeRouterProbeWidget(markerClass = 'template-router') {
  return defineComponent({
    name: 'RouterProbeWidget',
    setup() {
      const router = getCurrentInstance()?.appContext.config.globalProperties.$router as
        | { currentRoute?: { path?: string } }
        | undefined
      const path = router?.currentRoute?.path ?? 'missing'
      return () => h('span', { class: markerClass }, path)
    },
  })
}

/**
 * Shell stays open while `showDefault` toggles the default slot.
 * Used to assert: same-component slot unmount → destroy content (not park).
 */
export const ToggleDefaultSlotContainer = defineComponent({
  name: 'ToggleDefaultSlotContainer',
  props: {
    modelValue: Boolean,
    showDefault: { type: Boolean, default: true },
  },
  emits: ['update:modelValue'],
  setup(props, { slots }) {
    return () =>
      props.modelValue
        ? h(
            'motion-dialog',
            { 'data-show-default': String(props.showDefault) },
            [
              props.showDefault ? slots.default?.() : null,
              slots.footer?.(),
            ],
          )
        : null
  },
})

/**
 * Drawer shell with toggleable default slot.
 * Used with Container swap: new component mounts before default appears → park.
 */
export const ToggleDefaultSlotDrawerContainer = defineComponent({
  name: 'ToggleDefaultSlotDrawerContainer',
  props: {
    modelValue: Boolean,
    showDefault: { type: Boolean, default: true },
    size: String,
  },
  emits: ['update:modelValue'],
  setup(props, { slots }) {
    return () =>
      props.modelValue
        ? h(
            'motion-drawer',
            {
              'data-show-default': String(props.showDefault),
              'data-size': props.size,
            },
            props.showDefault ? slots.default?.() : null,
          )
        : null
  },
})

export function makeContent(withLayer = false) {
  return defineComponent({
    name: 'Content',
    props: { message: String },
    emits: ['done', 'cancel'],
    setup(props, { emit }) {
      const layer = withLayer
        ? defineLayer({
            props: { title: 'FromLayer', width: '600px' },
          })
        : null

      return () =>
        h('motion-div', { class: 'content' }, [
          h('span', { class: 'msg' }, props.message),
          layer
            ? h(LayerTemplate, { to: layer, name: 'footer' }, () =>
                h('button', { class: 'footer-btn' }, 'footer'),
              )
            : null,
          h('button', { class: 'done', onClick: () => emit('done') }, 'done'),
          h('button', { class: 'cancel', onClick: () => emit('cancel') }, 'cancel'),
        ])
    },
  })
}

export function makeContentWithDefineLayer(config: LayerConfigContainer = {}) {
  return defineComponent({
    name: 'ContentWithDefineLayer',
    props: { message: String, mode: String },
    emits: ['done', 'cancel'],
    setup(props, { emit }) {
      defineLayer(config)
      return () =>
        h('motion-div', { class: 'content' }, [
          h('span', { class: 'msg' }, props.message),
          h('button', { class: 'done', onClick: () => emit('done') }, 'done'),
          h('button', { class: 'cancel', onClick: () => emit('cancel') }, 'cancel'),
        ])
    },
  })
}

export function queryBodyDialog() {
  return document.body.querySelector('motion-dialog')
}

export function queryAllBodyDialogs() {
  return document.body.querySelectorAll('motion-dialog')
}

export const MinimalContainer = defineComponent({
  name: 'MinimalContainer',
  props: { modelValue: Boolean },
  setup(_props, { slots }) {
    return () => slots.default?.()
  },
})

/**
 * Always mounts default slot; only toggles visibility with display.
 * Keeps the Teleport anchor alive across close→open so content remounts by
 * openId key (Vue 2 hits mount-before-unmount; Vue 3 Teleport often does not).
 */
export const PersistentSlotContainer = defineComponent({
  name: 'PersistentSlotContainer',
  props: { modelValue: Boolean },
  emits: ['update:modelValue'],
  setup(props, { slots, emit }) {
    return () =>
      h(
        'motion-dialog',
        {
          'data-open': String(!!props.modelValue),
          style: { display: props.modelValue ? undefined : 'none' },
        },
        [
          slots.default?.(),
          slots.footer?.(),
          h(
            'button',
            {
              class: 'close-via-model',
              onClick: () => emit('update:modelValue', false),
            },
            'close',
          ),
        ],
      )
  },
})

/** Content A/B for content-ref remount race probes. */
export function makeMarkerContent(marker: 'A' | 'B') {
  return defineComponent({
    name: `MarkerContent${marker}`,
    props: { message: String },
    setup(props, { expose }) {
      expose({ marker })
      return () =>
        h('motion-div', { class: `content content-${marker.toLowerCase()}` }, [
          h('span', { class: 'msg' }, props.message ?? marker),
        ])
    },
  })
}

/** Container A/B for container-ref remount race probes. */
export function makeMarkerContainer(marker: 'A' | 'B') {
  return defineComponent({
    name: `MarkerContainer${marker}`,
    props: { modelValue: Boolean },
    emits: ['update:modelValue'],
    setup(props, { slots, expose }) {
      expose({ marker })
      return () =>
        props.modelValue
          ? h('motion-dialog', { 'data-container': marker }, [
              slots.default?.(),
              slots.footer?.(),
            ])
          : null
    },
  })
}

export function createMountedDialog(
  setup: (useLayer: ReturnType<typeof createLayer>) => {
    dialog: LayerInstance
    Content: ReturnType<typeof makeContent>
    onMounted?: () => void
  },
  createConfig?: Parameters<typeof createLayer>[1],
  withLayer = false,
) {
  const useLayer = createLayer(Container, createConfig)
  let dialog!: LayerInstance
  let Content!: ReturnType<typeof makeContent>

  const Host = defineComponent({
    setup() {
      const result = setup(useLayer)
      dialog = result.dialog
      Content = result.Content
      if (result.onMounted) onMounted(result.onMounted)
      return () => h('motion-host')
    },
  })

  return { useLayer, dialog, Content, Host }
}
