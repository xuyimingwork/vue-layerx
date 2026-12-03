import {
  defineComponent,
  defineVaporComponent,
  getCurrentInstance,
  h,
  onMounted,
  template,
  vaporInteropPlugin,
  type ComponentInternalInstance,
} from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createLayer } from 'vue-layerx'

function flushPromises() {
  return new Promise<void>((resolve) => setTimeout(resolve, 0))
}

const Container = defineComponent({
  name: 'Container',
  props: { modelValue: Boolean },
  emits: ['update:modelValue'],
  setup(props, { slots }) {
    return () => (props.modelValue ? h('motion-dialog', {}, [slots.default?.()]) : null)
  },
})

const renderVaporText = template('<div class="vapor-content">vapor-ok</div>', true)

const VaporContent = defineVaporComponent({
  name: 'VaporContent',
  setup() {
    return renderVaporText()
  },
}) as never

describe('vaporInteropPlugin × LayerApp', () => {
  it('should share host vapor/vdom appContext fields with layer content', async () => {
    const useLayer = createLayer(Container)
    const seen: { layer?: ComponentInternalInstance; host?: ComponentInternalInstance } = {}

    const LayerContent = defineComponent({
      name: 'ProbeContent',
      setup() {
        seen.layer = getCurrentInstance()!
        return () => h('span', { class: 'probe-content' }, 'ok')
      },
    })

    const dialog = useLayer(LayerContent)

    const Host = defineComponent({
      setup() {
        seen.host = getCurrentInstance()!
        dialog.bindHost()
        onMounted(() => dialog.open())
        return () => h('host-root')
      },
    })

    mount(Host, { global: { plugins: [vaporInteropPlugin] } })
    await flushPromises()

    expect(document.body.querySelector('.probe-content')).not.toBeNull()

    const layerCtx = seen.layer!.appContext as unknown as Record<string, unknown>
    const hostCtx = seen.host!.appContext as unknown as Record<string, unknown>

    expect(hostCtx.vapor).toBeTruthy()
    expect(layerCtx.vapor).toBe(hostCtx.vapor)
    expect(layerCtx.vdom).toBe(hostCtx.vdom)
    expect(seen.layer!.appContext.app).not.toBe(seen.host!.appContext.app)
  })

  it('should render a vapor component inside the layer when host installs the plugin', async () => {
    const useLayer = createLayer(Container)
    const dialog = useLayer(VaporContent)

    const Host = defineComponent({
      setup() {
        dialog.bindHost()
        onMounted(() => dialog.open())
        return () => h('host-root')
      },
    })

    mount(Host, { global: { plugins: [vaporInteropPlugin] } })
    await flushPromises()

    expect(document.body.querySelector('.vapor-content')?.textContent).toBe('vapor-ok')
  })
})
