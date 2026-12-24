import {
  createApp,
  defineComponent,
  h,
  nextTick,
  ref,
  shallowRef,
  vaporInteropPlugin,
} from 'vue'
import { describe, expect, it } from 'vitest'
import { createLayerLink } from 'vue-layerx'
import VaporLinkContent from '../fixtures/vapor-link-content.vue'
import VaporLinkDialog from '../fixtures/vapor-link-dialog.vue'

function flushPromises() {
  return new Promise<void>((resolve) => setTimeout(resolve, 0))
}

describe('createLayerLink with Vapor components', () => {
  it('should link vapor content and vapor container through defineLayer props and LayerTemplate slots', async () => {
    const { LinkContainer, LinkContent, LinkSlot, getLinkProp, getLink } =
      createLayerLink()
    const userId = ref('1')

    const Host = defineComponent({
      name: 'LinkHost',
      setup() {
        return () =>
          h('div', { class: 'link-host' }, [
            h(LinkContent, { as: VaporLinkContent, userId: userId.value }),
            h(LinkContainer, { as: VaporLinkDialog }),
            h('span', { class: 'link-title' }, String(getLinkProp('title', ''))),
            h(
              'span',
              { class: 'link-getlink-title' },
              String(getLink().props.title ?? ''),
            ),
            h(
              'span',
              { class: 'link-getlink-actions' },
              typeof getLink().slots.actions,
            ),
            h(LinkSlot, { name: 'actions' }),
          ])
      },
    })

    // Mount with createApp so the host and vapor interop share one Vue
    // runtime (Test Utils' wrapper refs cannot be normalized here).
    const container = document.createElement('div')
    document.body.appendChild(container)
    const app = createApp(Host)
    app.use(vaporInteropPlugin)
    app.mount(container)

    try {
      await flushPromises()

      expect(container.querySelector('.vapor-link-body')?.textContent).toBe('1')
      expect(
        container.querySelector('.vapor-link-dialog')?.getAttribute('data-title'),
      ).toBe('Vapor:1')
      expect(
        container.querySelector('.vapor-link-actions .vapor-link-footer')
          ?.textContent,
      ).toBe('footer')
      expect(container.querySelector('.vapor-link-action')?.textContent).toBe(
        'action',
      )
      expect(container.querySelector('.link-title')?.textContent).toBe('Vapor:1')
      expect(
        container.querySelector('.link-getlink-title')?.textContent,
      ).toBe('Vapor:1')
      expect(
        container.querySelector('.link-getlink-actions')?.textContent,
      ).toBe('function')

      userId.value = '2'
      await nextTick()
      await flushPromises()

      expect(
        container.querySelector('.vapor-link-dialog')?.getAttribute('data-title'),
      ).toBe('Vapor:2')
      expect(container.querySelector('.link-title')?.textContent).toBe('Vapor:2')
      expect(
        container.querySelector('.link-getlink-title')?.textContent,
      ).toBe('Vapor:2')
    } finally {
      app.unmount()
      container.remove()
    }
  })

  it('should let local attrs and slots override projected defineLayer props and slots on a vapor container', async () => {
    const { LinkContainer, LinkContent } = createLayerLink()

    const Host = defineComponent({
      name: 'LinkOverrideHost',
      setup() {
        return () =>
          h('div', [
            h(LinkContent, { as: VaporLinkContent, userId: '1' }),
            h(
              LinkContainer,
              { as: VaporLinkDialog, title: 'Local' },
              {
                default: () => h('span', { class: 'local-default' }, 'Local'),
                footer: () =>
                  h('span', { class: 'local-footer' }, 'Local footer'),
              },
            ),
          ])
      },
    })

    const container = document.createElement('div')
    document.body.appendChild(container)
    const app = createApp(Host)
    app.use(vaporInteropPlugin)
    app.mount(container)

    try {
      await flushPromises()

      expect(container.querySelector('.vapor-link-body')?.textContent).toBe('1')
      expect(
        container.querySelector('.vapor-link-dialog')?.getAttribute('data-title'),
      ).toBe('Local')
      expect(container.querySelector('.local-default')?.textContent).toBe('Local')
      expect(container.querySelector('.local-footer')?.textContent).toBe(
        'Local footer',
      )
      expect(container.querySelector('.vapor-link-footer')).toBeNull()
    } finally {
      app.unmount()
      container.remove()
    }
  })

  it('should clear projected define when LinkContent :as becomes undefined', async () => {
    const { LinkContainer, LinkContent, LinkSlot, getLinkProp } =
      createLayerLink()
    const as = shallowRef<unknown>(VaporLinkContent)

    const Host = defineComponent({
      name: 'LinkClearHost',
      setup() {
        return () =>
          h('div', [
            h(LinkContent, { as: as.value as never }),
            h(LinkContainer, { as: VaporLinkDialog }),
            h(LinkSlot, { name: 'actions' }),
            h('span', { class: 'link-title' }, String(getLinkProp('title', ''))),
          ])
      },
    })

    const container = document.createElement('div')
    document.body.appendChild(container)
    const app = createApp(Host)
    app.use(vaporInteropPlugin)
    app.mount(container)

    try {
      await flushPromises()

      expect(container.querySelector('.vapor-link-content')).toBeTruthy()
      expect(
        container.querySelector('.vapor-link-dialog')?.getAttribute('data-title'),
      ).toBe('Vapor:form')
      expect(container.querySelector('.vapor-link-action')?.textContent).toBe(
        'action',
      )
      expect(container.querySelector('.link-title')?.textContent).toBe(
        'Vapor:form',
      )

      as.value = undefined
      await nextTick()
      await flushPromises()

      expect(container.querySelector('.vapor-link-content')).toBeNull()
      expect(
        container.querySelector('.vapor-link-dialog')?.getAttribute('data-title'),
      ).toBe('')
      expect(container.querySelector('.vapor-link-action')).toBeNull()
      expect(container.querySelector('.link-title')?.textContent).toBe('')
    } finally {
      app.unmount()
      container.remove()
    }
  })
})
