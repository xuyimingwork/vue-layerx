import {
  defineComponent,
  defineVaporComponent,
  h,
  onMounted,
  ref,
  template,
  vaporInteropPlugin,
} from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import {
  createLayer,
  defineLayer,
  type LayerDefine,
  type LayerInstance,
} from 'vue-layerx'
import VaporDefineLayerFooter from '../fixtures/vapor-define-layer-footer.vue'

function flushPromises() {
  return new Promise<void>((resolve) => setTimeout(resolve, 0))
}

const Container = defineComponent({
  name: 'Container',
  props: {
    modelValue: Boolean,
    title: { type: String, default: '' },
    width: { type: String, default: '' },
  },
  emits: ['update:modelValue'],
  setup(props, { slots }) {
    return () =>
      props.modelValue
        ? h(
            'div',
            {
              class: 'layer-container',
              'data-title': props.title,
              'data-width': props.width,
            },
            [slots.default?.(), slots.footer?.()],
          )
        : null
  },
})

function mountHost(
  setupFn: () => (() => ReturnType<typeof h> | ReturnType<typeof h>[]) | void,
) {
  const Host = defineComponent({
    name: 'TestHost',
    setup() {
      const render = setupFn()
      return render ?? (() => h('div', { class: 'host-root' }))
    },
  })

  return mount(Host, {
    global: {
      plugins: [vaporInteropPlugin],
    },
  })
}

describe('defineLayer with vapor content', () => {
  it('should apply defineLayer container props from vapor content setup', async () => {
    const useLayer = createLayer(Container)
    let layer!: LayerDefine

    const renderTpl = template('<div class="vapor-define">ok</div>', true)
    const VaporDefine = defineVaporComponent({
      name: 'VaporDefine',
      setup() {
        layer = defineLayer({ props: { title: 'FromVapor', width: '420px' } })
        return renderTpl()
      },
    }) as never

    const dialog = useLayer(VaporDefine)
    mountHost(() => {
      dialog.bindHost()
      onMounted(() => dialog.open())
    })
    await flushPromises()

    expect(layer.exists).toBe(true)
    expect(document.body.querySelector('.vapor-define')).toBeTruthy()
    expect(
      document.body.querySelector('.layer-container')?.getAttribute('data-title'),
    ).toBe('FromVapor')
    expect(
      document.body.querySelector('.layer-container')?.getAttribute('data-width'),
    ).toBe('420px')
  })

  it('should update container title from vapor defineLayer getter without remounting content', async () => {
    const useLayer = createLayer(Container)
    const title = ref('First')

    const renderTpl = template('<div class="vapor-define-live">live</div>', true)
    const VaporDefine = defineVaporComponent({
      name: 'VaporDefineLive',
      setup() {
        defineLayer(() => ({ props: { title: title.value } }))
        return renderTpl()
      },
    }) as never

    const dialog = useLayer(VaporDefine)
    mountHost(() => {
      dialog.bindHost()
      onMounted(() => dialog.open())
    })
    await flushPromises()

    const content = document.body.querySelector('.vapor-define-live')
    expect(
      document.body.querySelector('.layer-container')?.getAttribute('data-title'),
    ).toBe('First')

    title.value = 'Second'
    await flushPromises()

    expect(document.body.querySelector('.vapor-define-live')).toBe(content)
    expect(
      document.body.querySelector('.layer-container')?.getAttribute('data-title'),
    ).toBe('Second')
  })

  it('should close when vapor defineLayer content.closeOn lists the event', async () => {
    const useLayer = createLayer(Container)

    const renderTpl = template('<button class="vapor-define-close">done</button>', true)
    const VaporDefine = defineVaporComponent({
      name: 'VaporDefineClose',
      emits: ['done'],
      setup(_, { emit }) {
        defineLayer({ content: { closeOn: ['done'] } })
        const el = renderTpl() as HTMLButtonElement
        el.addEventListener('click', () => emit('done'))
        return el
      },
    }) as never

    const dialog = useLayer(VaporDefine)
    mountHost(() => {
      dialog.bindHost()
    })
    dialog.open()
    await flushPromises()

    expect(dialog.visible).toBe(true)
    document.body.querySelector<HTMLButtonElement>('.vapor-define-close')!.click()
    await flushPromises()

    expect(dialog.visible).toBe(false)
  })

  it('should deliver LayerTemplate :to defineLayer into the container footer', async () => {
    const useLayer = createLayer(Container)
    const dialog = useLayer(VaporDefineLayerFooter as never)

    mountHost(() => {
      dialog.bindHost()
      onMounted(() => dialog.open())
    })
    await flushPromises()

    expect(
      document.body.querySelector('.vapor-define-footer')?.textContent,
    ).toContain('body')
    expect(
      document.body.querySelector('.layer-container')?.getAttribute('data-title'),
    ).toBe('VaporDefine')
    expect(
      document.body.querySelector('.vapor-define-footer-slot')?.textContent,
    ).toBe('footer')
  })

  it('should drop defineLayer container props when reopen with vapor content that has no defineLayer', async () => {
    const useLayer = createLayer(Container)
    let dialog!: LayerInstance

    const renderDefined = template('<div class="vapor-defined">A</div>', true)
    const VaporDefined = defineVaporComponent({
      name: 'VaporDefined',
      setup() {
        defineLayer({ props: { title: 'KeepUntilSwap', width: '800px' } })
        return renderDefined()
      },
    }) as never

    const renderPlain = template('<div class="vapor-plain">B</div>', true)
    const VaporPlain = defineVaporComponent({
      name: 'VaporPlain',
      setup() {
        return renderPlain()
      },
    }) as never

    mountHost(() => {
      dialog = useLayer()
      dialog.bindHost()
    })

    dialog.open({ component: VaporDefined })
    await flushPromises()

    expect(
      document.body.querySelector('.layer-container')?.getAttribute('data-title'),
    ).toBe('KeepUntilSwap')

    dialog.close()
    await flushPromises()

    dialog.open({ component: VaporPlain })
    await flushPromises()

    expect(document.body.querySelector('.vapor-plain')).toBeTruthy()
    expect(
      document.body.querySelector('.layer-container')?.getAttribute('data-title'),
    ).toBeFalsy()
    expect(
      document.body.querySelector('.layer-container')?.getAttribute('data-width'),
    ).toBeFalsy()
  })

  it('should warn when vapor content calls defineLayer twice in the same setup', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const useLayer = createLayer(Container)

    const renderTpl = template('<div class="vapor-define-twice">twice</div>', true)
    const VaporDefine = defineVaporComponent({
      name: 'VaporDefineTwice',
      setup() {
        defineLayer({ props: { title: 'First' } })
        defineLayer({ props: { title: 'Second', width: '400px' } })
        return renderTpl()
      },
    }) as never

    const dialog = useLayer(VaporDefine)
    mountHost(() => {
      dialog.bindHost()
      onMounted(() => dialog.open())
    })
    await flushPromises()

    expect(
      document.body.querySelector('.layer-container')?.getAttribute('data-title'),
    ).toBe('Second')
    expect(
      document.body.querySelector('.layer-container')?.getAttribute('data-width'),
    ).toBe('400px')
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining(
        'defineLayer() called more than once in the same setup; latter wins',
      ),
    )
    warn.mockRestore()
  })
})
