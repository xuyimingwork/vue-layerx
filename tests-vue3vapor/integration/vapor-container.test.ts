import {
  defineComponent,
  defineVaporComponent,
  h,
  nextTick,
  onMounted,
  onUnmounted,
  provide,
  ref,
  shallowRef,
  template,
  vaporInteropPlugin,
} from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createLayer, LayerTemplate } from 'vue-layerx'
import VaporContainerSFC from '../fixtures/vapor-container.vue'
import VaporContainerExposedSFC from '../fixtures/vapor-container-exposed.vue'
import VaporDrawerSFC from '../fixtures/vapor-drawer.vue'
import VaporSwapASFC from '../fixtures/vapor-swap-a.vue'
import VaporSwapBSFC from '../fixtures/vapor-swap-b.vue'
import VaporInjectContainerSFC from '../fixtures/vapor-inject-container.vue'
import { AncestorKey, HostKey, VaporUnmountKey } from '../fixtures/keys'

function flushPromises() {
  return new Promise<void>((resolve) => setTimeout(resolve, 0))
}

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

const VdomContainer = defineComponent({
  name: 'VdomContainer',
  props: { modelValue: Boolean },
  emits: ['update:modelValue'],
  setup(props, { slots }) {
    return () =>
      props.modelValue ? h('div', { class: 'vdom-container' }, [slots.default?.()]) : null
  },
})

describe('Vapor component as layer container', () => {
  describe('lifecycle (open / close / reopen / unmount)', () => {
    it(
      'should mount and unmount vapor container and VDOM content on open / close / reopen',
      async () => {
      let contentMounts = 0
      let contentUnmounts = 0

      const useLayer = createLayer(VaporContainerSFC)

      const VdomContent = defineComponent({
        name: 'VdomContent',
        props: { label: { type: String, default: '' } },
        setup(props) {
          onMounted(() => {
            contentMounts += 1
          })
          onUnmounted(() => {
            contentUnmounts += 1
          })
          return () => h('div', { class: 'vdom-content' }, props.label)
        },
      })

      const dialog = useLayer(VdomContent, { props: { label: 'first' } })

      mountHost(() => {
        dialog.bindHost()
      })

      dialog.open()
      await flushPromises()
      expect(document.body.querySelector('.vapor-container')).not.toBeNull()
      expect(document.body.querySelector('.vapor-container .vdom-content')?.textContent).toBe(
        'first',
      )
      expect(contentMounts).toBe(1)
      expect(contentUnmounts).toBe(0)

      dialog.close()
      await flushPromises()
      expect(document.body.querySelector('.vapor-container')).toBeNull()
      expect(document.body.querySelector('.vdom-content')).toBeNull()
      expect(contentUnmounts).toBe(1)

      dialog.open({ props: { label: 'second' } })
      await flushPromises()
      expect(document.body.querySelector('.vapor-container .vdom-content')?.textContent).toBe(
        'second',
      )
      expect(contentMounts).toBe(2)
    })

    it('should dispose vapor container when host unmounts', async () => {
      const onUnmountSpy = vi.fn()
      const VaporContainer = VaporContainerSFC
      const useLayer = createLayer(VaporContainer)

      const VdomContent = defineComponent({
        setup: () => () => h('div', { class: 'vdom-dispose' }, 'alive'),
      })

      const dialog = useLayer(VdomContent)

      const wrapper = mountHost(
        () => {
          dialog.bindHost()
          onMounted(() => dialog.open())
        },
        { provide: { [VaporUnmountKey as symbol]: onUnmountSpy } },
      )

      await flushPromises()
      expect(document.body.querySelector('.vapor-container .vdom-dispose')).not.toBeNull()

      wrapper.unmount()
      await flushPromises()
      expect(onUnmountSpy).toHaveBeenCalledTimes(1)
      expect(document.body.querySelector('.vapor-container')).toBeNull()
    })
  })

  describe('model two-way sync and confirm', () => {
    it('should sync layer.visible to false and unmount content when vapor container emits update:modelValue(false)', async () => {
      const VaporContainer = VaporContainerSFC
      const useLayer = createLayer(VaporContainer)

      const VdomContent = defineComponent({
        setup: () => () => h('div', { class: 'vdom-body' }, 'body'),
      })

      const dialog = useLayer(VdomContent)

      mountHost(() => {
        dialog.bindHost()
      })

      dialog.open()
      await flushPromises()
      expect(dialog.visible).toBe(true)
      expect(document.body.querySelector('.vdom-body')).not.toBeNull()

      document.body.querySelector<HTMLButtonElement>('.vc-close')!.click()
      await flushPromises()

      expect(dialog.visible).toBe(false)
      expect(document.body.querySelector('.vapor-container')).toBeNull()
      expect(document.body.querySelector('.vdom-body')).toBeNull()
    })

    it('should support custom container.model prop and update event on vapor container', async () => {
      const useLayer = createLayer(VaporDrawerSFC, {
        model: 'open',
      })

      const VdomContent = defineComponent({
        setup: () => () => h('div', { class: 'drawer-body' }, 'drawer'),
      })

      const dialog = useLayer(VdomContent)

      mountHost(() => {
        dialog.bindHost()
      })

      dialog.open()
      await flushPromises()
      expect(document.body.querySelector('.vapor-drawer .drawer-body')?.textContent).toBe('drawer')

      document.body.querySelector<HTMLButtonElement>('.vapor-drawer .vc-close')!.click()
      await flushPromises()
      expect(dialog.visible).toBe(false)
      expect(document.body.querySelector('.vapor-drawer')).toBeNull()
    })

    it('should reject confirm with code close when vapor container emits update:modelValue(false)', async () => {
      const VaporContainer = VaporContainerSFC
      const useLayer = createLayer(VaporContainer)

      const VdomContent = defineComponent({
        setup: () => () => h('div', { class: 'confirm-body' }, 'confirm'),
      })

      const dialog = useLayer(VdomContent)

      mountHost(() => {
        dialog.bindHost()
      })

      const promise = dialog.confirm()
      await flushPromises()

      document.body.querySelector<HTMLButtonElement>('.vc-close')!.click()

      await expect(promise).rejects.toMatchObject({ code: 'close' })
      expect(dialog.visible).toBe(false)
    })
  })

  describe('container props and reactive config', () => {
    it('should merge create, use, and open tier container.props onto vapor container', async () => {
      const VaporContainer = VaporContainerSFC
      const useLayer = createLayer(VaporContainer, {
        props: { title: 'from-create', badge: 'create-badge' },
      })

      const VdomContent = defineComponent({
        setup: () => () => h('div', 'body'),
      })

      const dialog = useLayer(VdomContent, {
        container: { props: { badge: 'from-use' } },
      })

      mountHost(() => {
        dialog.bindHost()
      })

      dialog.open({
        container: { props: { title: 'from-open' } },
      })
      await flushPromises()

      const containerEl = document.body.querySelector<HTMLElement>('.vapor-container')!
      expect(containerEl.dataset.title).toBe('from-open')
      expect(containerEl.dataset.badge).toBe('from-use')
    })

    it('should update vapor container props reactively from getter config without re-open', async () => {
      const VaporContainer = VaporContainerSFC
      const useLayer = createLayer(VaporContainer)
      const title = ref('initial-title')

      const VdomContent = defineComponent({
        setup: () => () => h('div', 'body'),
      })

      const dialog = useLayer(VdomContent, () => ({
        container: { props: { title: title.value } },
      }))

      mountHost(() => {
        dialog.bindHost()
      })

      dialog.open()
      await flushPromises()
      expect(document.body.querySelector<HTMLElement>('.vapor-container')?.dataset.title).toBe(
        'initial-title',
      )

      title.value = 'updated-title'
      await nextTick()
      await flushPromises()
      expect(document.body.querySelector<HTMLElement>('.vapor-container')?.dataset.title).toBe(
        'updated-title',
      )
    })
  })

  describe('container slots and LayerTemplate', () => {
    it('should render named container slots without interfering with default content anchor', async () => {
      const VaporContainer = VaporContainerSFC
      const useLayer = createLayer(VaporContainer)

      const VdomContent = defineComponent({
        setup: () => () => h('div', { class: 'slot-body' }, 'Body'),
      })

      const dialog = useLayer(VdomContent, {
        container: {
          slots: {
            header: () => h('span', { class: 'c-header' }, 'Custom Header'),
            footer: () => h('span', { class: 'c-footer' }, 'Custom Footer'),
          },
        },
      })

      mountHost(() => {
        dialog.bindHost()
      })

      dialog.open()
      await flushPromises()

      expect(document.body.querySelector('.vc-header .c-header')?.textContent).toBe('Custom Header')
      expect(document.body.querySelector('.vc-body .slot-body')?.textContent).toBe('Body')
      expect(document.body.querySelector('.vc-footer .c-footer')?.textContent).toBe('Custom Footer')
    })

    it('should render LayerTemplate targeted to container slot with scoped slot props', async () => {
      const VaporContainer = VaporContainerSFC
      const useLayer = createLayer(VaporContainer)

      const VdomContent = defineComponent({
        setup: () => () => h('div', { class: 'tpl-body' }, 'Body'),
      })

      const dialog = useLayer(VdomContent, {
        container: { props: { title: 'ScopedTitle' } },
      })

      mountHost(() => {
        dialog.bindHost()
        onMounted(() => dialog.open())
        return () =>
          h('div', { class: 'host-root' }, [
            h(
              LayerTemplate,
              { to: dialog, container: true, name: 'header' },
              {
                default: (slotProps: { title: string; close: () => void }) =>
                  h(
                    'button',
                    { class: 'tpl-header-close', onClick: slotProps.close },
                    slotProps.title,
                  ),
              },
            ),
          ])
      })

      await flushPromises()
      const btn = document.body.querySelector<HTMLButtonElement>('.vc-header .tpl-header-close')!
      expect(btn.textContent).toBe('ScopedTitle')

      btn.click()
      await flushPromises()
      expect(dialog.visible).toBe(false)
    })
  })

  describe('layer.container ref and defineExpose', () => {
    it('should expose vapor container via layer.container ref and chain user container.props.ref', async () => {
      const useLayer = createLayer(VaporContainerExposedSFC)
      const userRef = ref<{ ping?: () => string; kind?: string } | null>(null)

      const VdomContent = defineComponent({
        setup: () => () => h('div', 'body'),
      })

      const dialog = useLayer(VdomContent, {
        container: { props: { ref: userRef } },
      })

      mountHost(() => {
        dialog.bindHost()
      })

      dialog.open()
      await flushPromises()

      const exposed = dialog.container as unknown as { ping: () => string; kind: string } | null
      expect(exposed).not.toBeNull()
      expect(exposed?.ping()).toBe('container-pong')
      expect(exposed?.kind).toBe('vapor')
      expect(userRef.value).toBe(exposed)
    })
  })

  describe('Vapor container × Vapor content', () => {
    it('should support full Vapor container + Vapor content confirm flow', async () => {
      const VaporContainer = VaporContainerSFC
      const useLayer = createLayer(VaporContainer)

      const renderContentTpl = template('<button class="vv-submit">submit</button>', true)
      const VaporContent = defineVaporComponent({
        name: 'VaporContent',
        emits: ['submit'],
        setup(_, { emit }) {
          const el = renderContentTpl() as HTMLButtonElement
          el.addEventListener('click', () => emit('submit', { ok: true }))
          return el
        },
      }) as never

      const dialog = useLayer(VaporContent, {
        closeOn: { submit: { when: 'always', confirmed: true } },
      })

      mountHost(() => {
        dialog.bindHost()
      })

      const promise = dialog.confirm()
      await flushPromises()
      expect(document.body.querySelector('.vapor-container .vv-submit')).not.toBeNull()

      document.body.querySelector<HTMLButtonElement>('.vv-submit')!.click()

      const result = await promise
      expect(result.data).toEqual({ ok: true })
      expect(dialog.visible).toBe(false)
      expect(document.body.querySelector('.vapor-container')).toBeNull()
    })
  })

  describe('container swap', () => {
    it('should preserve content local state when swapping between VDOM container and Vapor container', async () => {
      const VaporContainer = VaporSwapASFC
      const VaporAltContainer = VaporSwapBSFC
      const useLayer = createLayer(VdomContainer)
      let mounts = 0

      const StatefulContent = defineComponent({
        name: 'StatefulContent',
        setup(_, { expose }) {
          const count = ref(0)
          onMounted(() => {
            mounts += 1
          })
          expose({
            inc: () => {
              count.value += 1
            },
          })
          return () => h('div', { class: 'stateful-content' }, String(count.value))
        },
      })

      const currentContainer = shallowRef<unknown>(VdomContainer)
      const dialog = useLayer(StatefulContent, () => ({
        container: { component: currentContainer.value as never },
      }))

      mountHost(() => {
        dialog.bindHost()
      })

      dialog.open()
      await flushPromises()
      expect(mounts).toBe(1)
      expect(document.body.querySelector('.vdom-container .stateful-content')?.textContent).toBe(
        '0',
      )

      ;(dialog.content as unknown as { inc: () => void }).inc()
      await nextTick()
      expect(document.body.querySelector('.vdom-container .stateful-content')?.textContent).toBe(
        '1',
      )

      // VDOM -> Vapor
      currentContainer.value = VaporContainer
      await nextTick()
      await flushPromises()
      expect(mounts).toBe(1)
      expect(document.body.querySelector('.vdom-container')).toBeNull()
      expect(document.body.querySelector('.vapor-swap-a .stateful-content')?.textContent).toBe('1')

      // Vapor -> Vapor
      currentContainer.value = VaporAltContainer
      await nextTick()
      await flushPromises()
      expect(mounts).toBe(1)
      expect(document.body.querySelector('.vapor-swap-a')).toBeNull()
      expect(document.body.querySelector('.vapor-swap-b .stateful-content')?.textContent).toBe('1')
    })
  })

  describe('host context inheritance (bindHost)', () => {
    it('should inject host and ancestor values into vapor container via bindHost', async () => {
      const useLayer = createLayer(VaporInjectContainerSFC)
      const VdomContent = defineComponent({
        setup: () => () => h('div', { class: 'vic-content' }, 'ok'),
      })

      const dialog = useLayer(VdomContent)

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
      expect(document.body.querySelector('.vic-val')?.textContent).toBe('from-ancestor|from-host')
      expect(document.body.querySelector('.vic-body .vic-content')?.textContent).toBe('ok')
    })
  })
})
