import {
  computed,
  defineComponent,
  markRaw,
  nextTick,
  reactive,
  shallowRef,
} from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import * as compat from '@/compat'
import { withLayerStore } from '@/runtime/layer-store'
import { createLayerApp } from '@/runtime/create-layer-app'
import type { LayerHost } from '@/types/instance'
import { Container } from '@tests/fixtures/components'
import { withoutDom } from '@tests/helpers/dom'

function createTestApp() {
  const store = withLayerStore(
    reactive({
      create: computed(() => ({
        container: { component: markRaw(Container) },
      })),
      open: {},
    }),
    'use',
  )
  store.setup(computed(() => ({})))
  const state = reactive({ visible: false })
  const host = shallowRef<LayerHost | null>(null)
  const close = (payload?: { source?: string }) => {
    void payload
    state.visible = false
  }
  const layerApp = createLayerApp({
    store,
    state,
    host,
    onUpdateVisible: (value, payload) => {
      if (value) return
      close(payload)
    },
  })
  return { state, host, layerApp, close }
}

describe('createLayerApp', () => {
  it('should mount to document.body when visible becomes true', async () => {
    const { state, layerApp } = createTestApp()
    state.visible = true
    await nextTick()
    expect(document.body.querySelector('div')).toBeTruthy()
    layerApp.unmount()
  })

  it('should expose mounted state matching visibility', async () => {
    const { state, layerApp } = createTestApp()
    expect(layerApp.mounted).toBe(false)
    state.visible = true
    await nextTick()
    expect(layerApp.mounted).toBe(true)
    layerApp.unmount()
    expect(layerApp.mounted).toBe(false)
  })

  it('should remove mount element from document.body when unmount is called', async () => {
    const { state, layerApp } = createTestApp()
    state.visible = true
    await nextTick()
    expect(document.body.querySelector('div')).toBeTruthy()

    layerApp.unmount()
    expect(document.body.querySelector('div')).toBeFalsy()
  })

  it('should not throw when unmount is called before first mount', () => {
    const { layerApp } = createTestApp()
    expect(() => layerApp.unmount()).not.toThrow()
  })

  it('should remove prepared el when createPlatformRoot throws', async () => {
    const spy = vi
      .spyOn(compat, 'createPlatformRoot')
      .mockImplementation(() => {
        throw new Error('platform fail')
      })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const before = document.body.childElementCount
    const { state, layerApp } = createTestApp()

    state.visible = true
    await nextTick()

    expect(document.body.childElementCount).toBe(before)
    expect(layerApp.mounted).toBe(false)
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('createLayerApp: mount failed'),
    )

    spy.mockRestore()
    warn.mockRestore()
  })

  it('should warn when visible but adapter drops container.component', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const store = withLayerStore(
      reactive({
        create: computed(() => ({
          container: { component: markRaw(Container) },
          // Bypass LayerAdapter return contract to exercise runtime warn.
          adapter: (() => ({})) as never,
        })),
        open: {},
      }),
      'use',
    )
    store.setup(computed(() => ({})))
    const state = reactive({ visible: false })
    const host = shallowRef<LayerHost | null>(null)
    const layerApp = createLayerApp({
      store,
      state,
      host,
      onUpdateVisible: (value) => {
        if (value) return
        state.visible = false
      },
    })

    state.visible = true
    await nextTick()

    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('no container.component'),
    )

    layerApp.unmount()
    warn.mockRestore()
  })

  it('should hide layer without unmounting when visible becomes false', async () => {
    const { state, layerApp } = createTestApp()
    state.visible = true
    await nextTick()
    expect(document.body.querySelector('motion-dialog')).toBeTruthy()

    state.visible = false
    await nextTick()
    expect(document.body.querySelector('motion-dialog')).toBeFalsy()
    expect(document.body.querySelector('div')).toBeTruthy()

    layerApp.unmount()
  })

  it('should bridge host when host is set before visible becomes true', async () => {
    const wrapper = mount(defineComponent({ template: '<div />' }))
    const { state, host, layerApp } = createTestApp()
    host.value = wrapper.vm.$ as LayerHost
    state.visible = true
    await nextTick()
    expect(layerApp.mounted).toBe(true)
    layerApp.unmount()
  })

  it('should keep LayerApp appContext.app after host bridge', async () => {
    const wrapper = mount(defineComponent({ template: '<div />' }))
    const { state, host, layerApp } = createTestApp()
    host.value = wrapper.vm.$ as LayerHost
    state.visible = true
    await nextTick()

    const root = document.body.querySelector('div') as any
    const instance = root?.__vue_app__?._instance
    expect(instance).toBeTruthy()
    expect(instance.appContext.app).toBe(root.__vue_app__)
    expect(instance.appContext.app).not.toBe(wrapper.vm.$.appContext.app)
    // Host globals still reachable via prototype chain
    expect(Object.getPrototypeOf(instance.appContext)).toBe(
      (host.value as { appContext: unknown }).appContext,
    )

    layerApp.unmount()
  })

  it('should inherit host app plugin properties while shadowing devtools fields', async () => {
    const wrapper = mount(defineComponent({ template: '<div />' }))
    const hostApp = wrapper.vm.$.appContext.app as Record<PropertyKey, unknown>
    const pluginSymbol = Symbol('plugin')
    hostApp.__VUE_I18N_SYMBOL__ = pluginSymbol
    hostApp.__VUE_DEVTOOLS_APP_RECORD_ID__ = 'host-app-id'

    const { state, host, layerApp } = createTestApp()
    host.value = wrapper.vm.$ as LayerHost
    state.visible = true
    await nextTick()

    const root = document.body.querySelector('div') as any
    const layerVueApp = root?.__vue_app__?._instance?.appContext?.app
    expect(layerVueApp.__VUE_I18N_SYMBOL__).toBe(pluginSymbol)
    expect('__VUE_I18N_SYMBOL__' in layerVueApp).toBe(true)
    expect(layerVueApp.__VUE_DEVTOOLS_APP_RECORD_ID__).toBeUndefined()
    expect('__VUE_DEVTOOLS_APP_RECORD_ID__' in layerVueApp).toBe(false)

    // Writing devtools fields lands on LayerApp itself without mutating hostApp
    layerVueApp.__VUE_DEVTOOLS_APP_RECORD_ID__ = 'layer-app-id'
    expect(layerVueApp.__VUE_DEVTOOLS_APP_RECORD_ID__).toBe('layer-app-id')
    expect(hostApp.__VUE_DEVTOOLS_APP_RECORD_ID__).toBe('host-app-id')

    layerApp.unmount()
  })

  it('should delegate non-devtools writes on LayerApp without mutating hostApp', async () => {
    const wrapper = mount(defineComponent({ template: '<div />' }))
    const hostApp = wrapper.vm.$.appContext.app as Record<PropertyKey, unknown>

    const { state, host, layerApp } = createTestApp()
    host.value = wrapper.vm.$ as LayerHost
    state.visible = true
    await nextTick()

    const root = document.body.querySelector('div') as any
    const layerVueApp = root?.__vue_app__?._instance?.appContext?.app

    layerVueApp.__CUSTOM_PLUGIN__ = 'layer-plugin'
    expect(layerVueApp.__CUSTOM_PLUGIN__).toBe('layer-plugin')
    expect(hostApp.__CUSTOM_PLUGIN__).toBeUndefined()

    layerApp.unmount()
  })

  it('should remount LayerApp on next open when host changes while visible', async () => {
    const first = mount(defineComponent({ template: '<div />' }))
    const second = mount(defineComponent({ template: '<div />' }))
    const { state, host, layerApp } = createTestApp()

    const layerInstance = () => {
      for (const node of document.body.querySelectorAll('div')) {
        const app = (node as { __vue_app__?: { _instance?: { appContext: unknown } } })
          .__vue_app__
        if (app?._instance) return app._instance
      }
      return null
    }

    host.value = first.vm.$ as LayerHost
    state.visible = true
    await nextTick()

    const before = layerInstance()
    expect(Object.getPrototypeOf(before!.appContext)).toBe(
      (first.vm.$ as { appContext: unknown }).appContext,
    )

    host.value = second.vm.$ as LayerHost
    await nextTick()
    expect(layerInstance()).toBe(before)
    expect(Object.getPrototypeOf(before!.appContext)).toBe(
      (first.vm.$ as { appContext: unknown }).appContext,
    )

    state.visible = false
    await nextTick()
    state.visible = true
    await nextTick()

    const after = layerInstance()
    expect(after).not.toBe(before)
    expect(Object.getPrototypeOf(after!.appContext)).toBe(
      (second.vm.$ as { appContext: unknown }).appContext,
    )

    layerApp.unmount()
  })
})

describe('createLayerApp / name', () => {
  it('should give each LayerApp a distinct auto-increment name', async () => {
    const first = createTestApp()
    const second = createTestApp()
    first.state.visible = true
    second.state.visible = true
    await nextTick()

    const names = [...document.body.querySelectorAll('div')]
      .map((node) => (node as { __vue_app__?: { _component: { name: string } } }).__vue_app__)
      .filter((app) => app)
      .map((app) => app!._component.name)
    expect(names).toHaveLength(2)
    for (const name of names) expect(name).toMatch(/^LayerApp\d+$/)
    expect(names[0]).not.toBe(names[1])

    first.layerApp.unmount()
    second.layerApp.unmount()
  })
})

describe('createLayerApp / SSR', () => {
  it('should not throw and stay unmounted when visible becomes true without DOM', () => {
    withoutDom(() => {
      const { state, layerApp } = createTestApp()
      expect(() => {
        state.visible = true
      }).not.toThrow()
      expect(layerApp.mounted).toBe(false)
      expect(document).toBeUndefined()
    })
  })

  it('should not throw when unmount is called without DOM and without prior mount', () => {
    withoutDom(() => {
      const { state, layerApp } = createTestApp()
      state.visible = true
      expect(() => layerApp.unmount()).not.toThrow()
      expect(layerApp.mounted).toBe(false)
    })
  })

  it('should mount when DOM becomes available and visible toggles', async () => {
    const originalDocument = globalThis.document
    vi.stubGlobal('document', undefined)
    const { state, layerApp } = createTestApp()
    state.visible = true
    expect(layerApp.mounted).toBe(false)

    vi.stubGlobal('document', originalDocument)
    state.visible = false
    state.visible = true
    await nextTick()
    expect(layerApp.mounted).toBe(true)
    expect(document.body.querySelector('div')).toBeTruthy()
    layerApp.unmount()
  })

  it('should mount on create when visible and DOM are both available', () => {
    const store = withLayerStore(
      reactive({
        create: computed(() => ({
          container: { component: markRaw(Container) },
        })),
        open: {},
      }),
      'use',
    )
    store.setup(computed(() => ({})))
    const state = reactive({ visible: true })
    const host = shallowRef<LayerHost | null>(null)
    const layerApp = createLayerApp({
      store,
      state,
      host,
      onUpdateVisible: (value) => {
        if (value) return
        state.visible = false
      },
    })
    expect(layerApp.mounted).toBe(true)
    layerApp.unmount()
  })

  it('should mount when visible toggles after DOM becomes available', async () => {
    const originalDocument = globalThis.document
    vi.stubGlobal('document', undefined)
    const { state, host, layerApp } = createTestApp()
    state.visible = true
    expect(layerApp.mounted).toBe(false)

    vi.stubGlobal('document', originalDocument)
    const wrapper = mount(defineComponent({ template: '<div />' }))
    host.value = wrapper.vm.$ as LayerHost
    state.visible = false
    state.visible = true
    await nextTick()
    expect(layerApp.mounted).toBe(true)
    layerApp.unmount()
  })
})
