import {
  createSlot,
  defineComponent,
  defineVaporComponent,
  h,
  inject,
  insert,
  nextTick,
  onMounted,
  onUnmounted,
  provide,
  ref,
  shallowRef,
  template,
  vaporInteropPlugin,
  watchEffect,
  type InjectionKey,
} from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createLayer, LayerNoContainer, LayerTemplate } from 'vue-layerx'

function flushPromises() {
  return new Promise<void>((resolve) => setTimeout(resolve, 0))
}

const Container = defineComponent({
  name: 'Container',
  props: {
    modelValue: Boolean,
    title: { type: String, default: '' },
  },
  emits: ['update:modelValue'],
  setup(props, { slots }) {
    return () =>
      props.modelValue
        ? h('div', { class: 'layer-container', 'data-title': props.title }, [slots.default?.()])
        : null
  },
})

const AltContainer = defineComponent({
  name: 'AltContainer',
  props: {
    modelValue: Boolean,
  },
  emits: ['update:modelValue'],
  setup(props, { slots }) {
    return () =>
      props.modelValue ? h('section', { class: 'alt-container' }, [slots.default?.()]) : null
  },
})

function mountHost(
  setupFn: () => (() => ReturnType<typeof h> | ReturnType<typeof h>[]) | void,
  options?: {
    plugins?: unknown[]
    provide?: Record<string | symbol, unknown>
  },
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
      plugins: [vaporInteropPlugin, ...(options?.plugins ?? [])],
      provide: options?.provide,
    },
  })
}

describe('Vapor component as layer content', () => {
  describe('lifecycle (open / close / reopen / unmount)', () => {
    it('should unmount vapor content when close is called and remount on reopen', async () => {
      const useLayer = createLayer(Container)
      let mounts = 0
      let unmounts = 0

      const renderTpl = template('<div class="vapor-life"></div>', true)
      const VaporLife = defineVaporComponent({
        name: 'VaporLife',
        props: { label: { type: String, default: '' } },
        setup(props) {
          const el = renderTpl() as HTMLElement
          watchEffect(() => {
            el.textContent = props.label
          })
          onMounted(() => {
            mounts += 1
          })
          onUnmounted(() => {
            unmounts += 1
          })
          return el
        },
      }) as never

      const dialog = useLayer(VaporLife, { props: { label: 'first' } })

      mountHost(() => {
        dialog.bindHost()
      })

      dialog.open()
      await flushPromises()
      expect(mounts).toBe(1)
      expect(unmounts).toBe(0)
      expect(document.body.querySelector('.vapor-life')?.textContent).toBe('first')

      dialog.close()
      await flushPromises()
      expect(unmounts).toBe(1)
      expect(document.body.querySelector('.vapor-life')).toBeNull()

      dialog.open({ props: { label: 'second' } })
      await flushPromises()
      expect(mounts).toBe(2)
      expect(document.body.querySelector('.vapor-life')?.textContent).toBe('second')
    })

    it('should update vapor content props without remounting when open is called while visible', async () => {
      const useLayer = createLayer(Container)
      let mounts = 0

      const renderTpl = template('<div class="vapor-update"></div>', true)
      const VaporUpdate = defineVaporComponent({
        name: 'VaporUpdate',
        props: { count: { type: Number, default: 0 } },
        setup(props) {
          const el = renderTpl() as HTMLElement
          watchEffect(() => {
            el.textContent = String(props.count)
          })
          onMounted(() => {
            mounts += 1
          })
          return el
        },
      }) as never

      const dialog = useLayer(VaporUpdate, { props: { count: 1 } })

      mountHost(() => {
        dialog.bindHost()
      })

      dialog.open()
      await flushPromises()
      expect(mounts).toBe(1)
      expect(document.body.querySelector('.vapor-update')?.textContent).toBe('1')

      dialog.open({ props: { count: 2 } })
      await flushPromises()
      expect(mounts).toBe(1)
      expect(document.body.querySelector('.vapor-update')?.textContent).toBe('2')
    })

    it('should dispose vapor content when host unmounts', async () => {
      const useLayer = createLayer(Container)
      const onUnmountSpy = vi.fn()

      const renderTpl = template('<div class="vapor-dispose">alive</div>', true)
      const VaporDispose = defineVaporComponent({
        name: 'VaporDispose',
        setup() {
          onUnmounted(onUnmountSpy)
          return renderTpl()
        },
      }) as never

      const dialog = useLayer(VaporDispose)

      const wrapper = mountHost(() => {
        dialog.bindHost()
        onMounted(() => dialog.open())
      })

      await flushPromises()
      expect(document.body.querySelector('.vapor-dispose')).not.toBeNull()

      wrapper.unmount()
      await flushPromises()
      expect(onUnmountSpy).toHaveBeenCalledTimes(1)
      expect(document.body.querySelector('.vapor-dispose')).toBeNull()
    })
  })

  describe('props, reactive config, and content swap', () => {
    it('should merge and pass props from create, use, and open tiers to vapor content', async () => {
      const useLayer = createLayer(Container, {
        content: { props: { a: 'from-create', b: 'from-create' } },
      })

      const renderTpl = template('<div class="vapor-merged"></div>', true)
      const VaporMerged = defineVaporComponent({
        name: 'VaporMerged',
        props: {
          a: { type: String, default: '' },
          b: { type: String, default: '' },
          c: { type: String, default: '' },
        },
        setup(props) {
          const el = renderTpl() as HTMLElement
          watchEffect(() => {
            el.textContent = `${props.a}|${props.b}|${props.c}`
          })
          return el
        },
      }) as never

      const dialog = useLayer(VaporMerged, {
        props: { b: 'from-use', c: 'from-use' },
      })

      mountHost(() => {
        dialog.bindHost()
      })

      dialog.open({ props: { c: 'from-open' } })
      await flushPromises()

      expect(document.body.querySelector('.vapor-merged')?.textContent).toBe(
        'from-create|from-use|from-open',
      )
    })

    it('should update vapor content props reactively from getter config without re-open', async () => {
      const useLayer = createLayer(Container)
      const message = ref('initial')

      const renderTpl = template('<div class="vapor-reactive"></div>', true)
      const VaporReactive = defineVaporComponent({
        name: 'VaporReactive',
        props: { text: { type: String, default: '' } },
        setup(props) {
          const el = renderTpl() as HTMLElement
          watchEffect(() => {
            el.textContent = props.text
          })
          return el
        },
      }) as never

      const dialog = useLayer(VaporReactive, () => ({
        props: { text: message.value },
      }))

      mountHost(() => {
        dialog.bindHost()
      })

      dialog.open()
      await flushPromises()
      expect(document.body.querySelector('.vapor-reactive')?.textContent).toBe('initial')

      message.value = 'updated'
      await nextTick()
      await flushPromises()
      expect(document.body.querySelector('.vapor-reactive')?.textContent).toBe('updated')
    })

    it('should swap vapor content component via open-tier content.component override', async () => {
      const useLayer = createLayer(Container)

      const renderA = template('<div class="vapor-a">A</div>', true)
      const VaporA = defineVaporComponent({
        name: 'VaporA',
        setup() {
          return renderA()
        },
      }) as never

      const renderB = template('<div class="vapor-b">B</div>', true)
      const VaporB = defineVaporComponent({
        name: 'VaporB',
        setup() {
          return renderB()
        },
      }) as never

      const dialog = useLayer(VaporA)

      mountHost(() => {
        dialog.bindHost()
      })

      dialog.open()
      await flushPromises()
      expect(document.body.querySelector('.vapor-a')?.textContent).toBe('A')
      expect(document.body.querySelector('.vapor-b')).toBeNull()

      dialog.open({ component: VaporB })
      await flushPromises()
      expect(document.body.querySelector('.vapor-a')).toBeNull()
      expect(document.body.querySelector('.vapor-b')?.textContent).toBe('B')
    })
  })

  describe('events, closeOn, and confirm', () => {
    it('should invoke props.onXxx listener when vapor content emits an event', async () => {
      const useLayer = createLayer(Container)
      const onSubmit = vi.fn()

      const renderTpl = template('<button class="vapor-emit-btn">submit</button>', true)
      const VaporEmitter = defineVaporComponent({
        name: 'VaporEmitter',
        emits: ['submit'],
        setup(_, { emit }) {
          const el = renderTpl() as HTMLButtonElement
          el.addEventListener('click', () => emit('submit', { id: 42 }))
          return el
        },
      }) as never

      const dialog = useLayer(VaporEmitter, {
        props: { onSubmit },
      })

      mountHost(() => {
        dialog.bindHost()
      })

      dialog.open()
      await flushPromises()

      document.body.querySelector<HTMLButtonElement>('.vapor-emit-btn')!.click()
      await flushPromises()

      expect(onSubmit).toHaveBeenCalledTimes(1)
      expect(onSubmit).toHaveBeenCalledWith({ id: 42 })
    })

    it('should close layer when vapor content emits an event listed in closeOn', async () => {
      const useLayer = createLayer(Container)

      const renderTpl = template('<button class="vapor-close-btn">done</button>', true)
      const VaporClosable = defineVaporComponent({
        name: 'VaporClosable',
        emits: ['done'],
        setup(_, { emit }) {
          const el = renderTpl() as HTMLButtonElement
          el.addEventListener('click', () => emit('done'))
          return el
        },
      }) as never

      const dialog = useLayer(VaporClosable, {
        closeOn: ['done'],
      })

      mountHost(() => {
        dialog.bindHost()
      })

      dialog.open()
      await flushPromises()
      expect(dialog.visible).toBe(true)

      document.body.querySelector<HTMLButtonElement>('.vapor-close-btn')!.click()
      await flushPromises()

      expect(dialog.visible).toBe(false)
      expect(document.body.querySelector('.vapor-close-btn')).toBeNull()
    })

    it('should resolve confirm with payload when vapor content emits a confirmed closeOn event', async () => {
      const useLayer = createLayer(Container)

      const renderTpl = template('<button class="vapor-confirm-btn">ok</button>', true)
      const VaporConfirm = defineVaporComponent({
        name: 'VaporConfirm',
        emits: ['submit'],
        setup(_, { emit }) {
          const el = renderTpl() as HTMLButtonElement
          el.addEventListener('click', () => emit('submit', { saved: true }, 'extra'))
          return el
        },
      }) as never

      const dialog = useLayer(VaporConfirm, {
        closeOn: {
          submit: { when: 'always', confirmed: true },
        },
      })

      mountHost(() => {
        dialog.bindHost()
      })

      const promise = dialog.confirm()
      await flushPromises()

      document.body.querySelector<HTMLButtonElement>('.vapor-confirm-btn')!.click()

      const result = await promise
      expect(result.data).toEqual({ saved: true })
      expect(result.args).toEqual([{ saved: true }, 'extra'])
      expect(dialog.visible).toBe(false)
    })

    it('should reject confirm with code close when vapor content emits a non-confirmed closeOn event', async () => {
      const useLayer = createLayer(Container)

      const renderTpl = template('<button class="vapor-cancel-btn">cancel</button>', true)
      const VaporCancel = defineVaporComponent({
        name: 'VaporCancel',
        emits: ['cancel'],
        setup(_, { emit }) {
          const el = renderTpl() as HTMLButtonElement
          el.addEventListener('click', () => emit('cancel'))
          return el
        },
      }) as never

      const dialog = useLayer(VaporCancel, {
        closeOn: ['cancel'],
      })

      mountHost(() => {
        dialog.bindHost()
      })

      const promise = dialog.confirm()
      await flushPromises()

      document.body.querySelector<HTMLButtonElement>('.vapor-cancel-btn')!.click()

      await expect(promise).rejects.toMatchObject({ code: 'close' })
      expect(dialog.visible).toBe(false)
    })
  })

  describe('instance refs and defineExpose', () => {
    it('should expose vapor content via layer.content ref and defineExpose after open', async () => {
      const useLayer = createLayer(Container)

      const renderTpl = template('<div class="vapor-expose">expose</div>', true)
      const VaporExpose = defineVaporComponent({
        name: 'VaporExpose',
        setup(_, { expose }) {
          expose({
            ping: () => 'pong',
            version: 36,
          })
          return renderTpl()
        },
      }) as never

      const dialog = useLayer(VaporExpose)

      mountHost(() => {
        dialog.bindHost()
      })

      dialog.open()
      await flushPromises()

      const exposed = dialog.content as unknown as { ping: () => string; version: number } | null
      expect(exposed).not.toBeNull()
      expect(exposed?.ping()).toBe('pong')
      expect(exposed?.version).toBe(36)
    })

    it('should reset layer.content ref to null after close', async () => {
      const useLayer = createLayer(Container)

      const renderTpl = template('<div class="vapor-ref-reset">reset</div>', true)
      const VaporRefReset = defineVaporComponent({
        name: 'VaporRefReset',
        setup(_, { expose }) {
          expose({ alive: true })
          return renderTpl()
        },
      }) as never

      const dialog = useLayer(VaporRefReset)

      mountHost(() => {
        dialog.bindHost()
      })

      dialog.open()
      await flushPromises()
      expect(dialog.content).not.toBeNull()

      dialog.close()
      await flushPromises()
      expect(dialog.content).toBeNull()
    })

    it('should chain user props.ref with internal layer.content ref on vapor content', async () => {
      const useLayer = createLayer(Container)
      const userRef = ref<{ token?: string } | null>(null)

      const renderTpl = template('<div class="vapor-chain-ref">chain</div>', true)
      const VaporChainRef = defineVaporComponent({
        name: 'VaporChainRef',
        setup(_, { expose }) {
          expose({ token: 'vapor-token' })
          return renderTpl()
        },
      }) as never

      const dialog = useLayer(VaporChainRef, {
        props: { ref: userRef },
      })

      mountHost(() => {
        dialog.bindHost()
      })

      dialog.open()
      await flushPromises()

      expect(userRef.value?.token).toBe('vapor-token')
      expect(dialog.content).toBe(userRef.value)
    })
  })

  describe('slots and LayerTemplate', () => {
    it('should render content slots from use/open config into vapor content', async () => {
      const useLayer = createLayer(Container)

      const renderTpl = template('<div class="vapor-with-slots"></div>', true)
      const VaporWithSlots = defineVaporComponent({
        name: 'VaporWithSlots',
        setup() {
          const el = renderTpl() as HTMLElement
          insert(createSlot('header', null), el)
          insert(createSlot('default', null), el)
          return el
        },
      }) as never

      const dialog = useLayer(VaporWithSlots, {
        slots: {
          header: () => h('span', { class: 'slot-header' }, 'Header'),
        },
      })

      mountHost(() => {
        dialog.bindHost()
      })

      dialog.open({
        slots: {
          default: () => h('span', { class: 'slot-body' }, 'Body'),
        },
      })
      await flushPromises()

      expect(document.body.querySelector('.vapor-with-slots .slot-header')?.textContent).toBe(
        'Header',
      )
      expect(document.body.querySelector('.vapor-with-slots .slot-body')?.textContent).toBe('Body')
    })

    it('should render LayerTemplate targeted to LayerInstance into vapor content slot with scoped slot props', async () => {
      const useLayer = createLayer(Container)

      const renderTpl = template('<div class="vapor-scoped-host"></div>', true)
      const VaporScopedSlots = defineVaporComponent({
        name: 'VaporScopedSlots',
        setup() {
          const el = renderTpl() as HTMLElement
          insert(
            createSlot('actions', {
              label: () => 'Save',
              count: () => 7,
            }),
            el,
          )
          return el
        },
      }) as never

      const dialog = useLayer(VaporScopedSlots)

      mountHost(() => {
        dialog.bindHost()
        onMounted(() => dialog.open())
        return () =>
          h('div', { class: 'host-root' }, [
            h(
              LayerTemplate,
              { to: dialog, name: 'actions' },
              {
                default: (slotProps: { label: string; count: number }) =>
                  h('span', { class: 'tpl-action' }, `${slotProps.label}:${slotProps.count}`),
              },
            ),
          ])
      })

      await flushPromises()
      expect(document.body.querySelector('.vapor-scoped-host .tpl-action')?.textContent).toBe(
        'Save:7',
      )
    })
  })

  describe('host context inheritance (bindHost)', () => {
    it('should inject values provided by host and ancestor into vapor content', async () => {
      const useLayer = createLayer(Container)
      const AncestorKey: InjectionKey<string> = Symbol('ancestor')
      const HostKey: InjectionKey<string> = Symbol('host')

      const renderTpl = template('<div class="vapor-inject"></div>', true)
      const VaporInject = defineVaporComponent({
        name: 'VaporInject',
        setup() {
          const ancestorVal = inject(AncestorKey, 'missing')
          const hostVal = inject(HostKey, 'missing')
          const el = renderTpl() as HTMLElement
          el.textContent = `${ancestorVal}|${hostVal}`
          return el
        },
      }) as never

      const dialog = useLayer(VaporInject)

      mountHost(
        () => {
          provide(HostKey, 'from-host')
          dialog.bindHost()
          onMounted(() => dialog.open())
        },
        {
          provide: {
            [AncestorKey as symbol]: 'from-ancestor',
          },
        },
      )

      await flushPromises()
      expect(document.body.querySelector('.vapor-inject')?.textContent).toBe(
        'from-ancestor|from-host',
      )
    })

    it('should inject app-level values provided by host plugin into vapor content', async () => {
      const useLayer = createLayer(Container)
      const PluginKey: InjectionKey<string> = Symbol('plugin')

      const renderTpl = template('<div class="vapor-plugin-inject"></div>', true)
      const VaporPluginInject = defineVaporComponent({
        name: 'VaporPluginInject',
        setup() {
          const val = inject(PluginKey, 'missing')
          const el = renderTpl() as HTMLElement
          el.textContent = val
          return el
        },
      }) as never

      const dialog = useLayer(VaporPluginInject)

      mountHost(
        () => {
          dialog.bindHost()
          onMounted(() => dialog.open())
        },
        {
          plugins: [
            {
              install(app: { provide: (key: InjectionKey<string>, value: string) => void }) {
                app.provide(PluginKey, 'from-host-plugin')
              },
            },
          ],
        },
      )

      await flushPromises()
      expect(document.body.querySelector('.vapor-plugin-inject')?.textContent).toBe(
        'from-host-plugin',
      )
    })
  })

  describe('clone, LayerNoContainer, and container swap', () => {
    it('should support parallel open with independent state via clone using vapor content', async () => {
      const useLayer = createLayer(Container)

      const renderTpl = template('<div class="vapor-clone"></div>', true)
      const VaporClone = defineVaporComponent({
        name: 'VaporClone',
        props: { name: { type: String, default: '' } },
        setup(props) {
          const el = renderTpl() as HTMLElement
          watchEffect(() => {
            el.textContent = props.name
          })
          return el
        },
      }) as never

      const base = useLayer(VaporClone, { props: { name: 'base' } })
      const cloned = base.clone({ props: { name: 'cloned' } })

      mountHost(() => {
        base.bindHost()
        cloned.bindHost()
      })

      base.open()
      cloned.open()
      await flushPromises()

      const texts = Array.from(document.body.querySelectorAll('.vapor-clone')).map(
        (n) => n.textContent,
      )
      expect(texts).toEqual(['base', 'cloned'])

      cloned.close()
      await flushPromises()

      const remaining = Array.from(document.body.querySelectorAll('.vapor-clone')).map(
        (n) => n.textContent,
      )
      expect(remaining).toEqual(['base'])
      expect(base.visible).toBe(true)
      expect(cloned.visible).toBe(false)
    })

    it('should render vapor content directly with createLayer(LayerNoContainer)', async () => {
      const useLayer = createLayer(LayerNoContainer)

      const renderTpl = template('<div class="vapor-monolith"></div>', true)
      const VaporMonolith = defineVaporComponent({
        name: 'VaporMonolith',
        props: { text: { type: String, default: '' } },
        setup(props) {
          const el = renderTpl() as HTMLElement
          watchEffect(() => {
            el.textContent = props.text
          })
          return el
        },
      }) as never

      const dialog = useLayer(VaporMonolith, { props: { text: 'no-container-ok' } })

      mountHost(() => {
        dialog.bindHost()
      })

      dialog.open()
      await flushPromises()

      expect(document.body.querySelector('.layer-container')).toBeNull()
      expect(document.body.querySelector('.vapor-monolith')?.textContent).toBe('no-container-ok')
    })

    it('should preserve vapor content local state when container.component swaps while visible', async () => {
      const useLayer = createLayer(Container)
      let mounts = 0

      const renderTpl = template('<div class="vapor-stateful"></div>', true)
      const VaporStateful = defineVaporComponent({
        name: 'VaporStateful',
        setup(_, { expose }) {
          const localCount = ref(0)
          const el = renderTpl() as HTMLElement
          watchEffect(() => {
            el.textContent = String(localCount.value)
          })
          onMounted(() => {
            mounts += 1
          })
          expose({
            inc: () => {
              localCount.value += 1
            },
          })
          return el
        },
      }) as never

      const containerComp = shallowRef(Container)
      const dialog = useLayer(VaporStateful, () => ({
        container: { component: containerComp.value },
      }))

      mountHost(() => {
        dialog.bindHost()
      })

      dialog.open()
      await flushPromises()
      expect(mounts).toBe(1)
      expect(document.body.querySelector('.layer-container .vapor-stateful')?.textContent).toBe('0')

      ;(dialog.content as unknown as { inc: () => void }).inc()
      await nextTick()
      await flushPromises()
      expect(document.body.querySelector('.layer-container .vapor-stateful')?.textContent).toBe('1')

      containerComp.value = AltContainer
      await nextTick()
      await flushPromises()

      expect(mounts).toBe(1)
      expect(document.body.querySelector('.layer-container')).toBeNull()
      expect(document.body.querySelector('.alt-container .vapor-stateful')?.textContent).toBe('1')
    })
  })
})
