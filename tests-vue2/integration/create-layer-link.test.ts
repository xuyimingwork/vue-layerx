import Vue, { defineComponent, h, nextTick, ref } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { createLayerLink } from 'vue-layerx'
import LayerLinkContent from '../fixtures/layer-link-content.vue'
import LayerLinkDialog from '../fixtures/layer-link-dialog.vue'
import LayerLinkLocalSlotHost from '../fixtures/layer-link-local-slot-host.vue'
import LayerLinkProjectionHost from '../fixtures/layer-link-projection-host.vue'

function mountLink(render: () => unknown) {
  const Parent = defineComponent({
    setup() {
      return render
    },
  })
  const vm = new Vue(Parent as never).$mount()
  return {
    vm,
    root: vm.$el as HTMLElement,
    destroy() {
      vm.$destroy()
    },
  }
}

function withSilencedVueWarn(run: () => void) {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const warnHandler = Vue.config.warnHandler
  Vue.config.warnHandler = () => {}
  try {
    run()
  } finally {
    Vue.config.warnHandler = warnHandler
    warn.mockRestore()
  }
}

describe('createLayerLink (Vue 2.7)', () => {
  describe('LinkContent', () => {
    it('should render the :as root when LinkContent is mounted', () => {
      const { LinkContent } = createLayerLink()
      const { root, destroy } = mountLink(() =>
        h('div', [h(LinkContent as never, { attrs: { as: LayerLinkContent } })]),
      )

      expect(root.querySelector('.form')?.textContent).toBe('form')
      destroy()
    })

    it('should expose the inner :as instance on content', () => {
      const { LinkContent } = createLayerLink()
      const contentRef = ref<{ content: unknown } | null>(null)
      const { destroy } = mountLink(() =>
        h(LinkContent as never, {
          attrs: { as: LayerLinkContent },
          ref: contentRef,
        }),
      )

      expect(contentRef.value?.content).toBeTruthy()
      destroy()
    })

    it('should render nothing when :as is missing', () => {
      withSilencedVueWarn(() => {
        const { LinkContent } = createLayerLink()
        const content = new Vue(LinkContent as never).$mount()
        expect(content.$el.nodeType).toBe(8)
        content.$destroy()
      })
    })
  })

  describe('LinkContainer', () => {
    it('should project defineLayer container props and slots onto :as when LinkContent is mounted', () => {
      const { LinkContainer, LinkContent } = createLayerLink()
      const { root, destroy } = mountLink(() =>
        h('div', [
          h(LinkContent as never, { attrs: { as: LayerLinkContent } }),
          h(LinkContainer as never, { attrs: { as: LayerLinkDialog } }),
        ]),
      )

      expect(root.querySelector('.dialog')?.getAttribute('title')).toBe(
        'FromDefine',
      )
      expect(root.querySelector('.projected-default')?.textContent).toBe(
        'Projected',
      )
      expect(root.querySelector('.projected-footer')?.textContent).toBe('Save')
      destroy()
    })

    it('should let local attrs override projected props', () => {
      const { LinkContainer, LinkContent } = createLayerLink()
      const { root, destroy } = mountLink(() =>
        h('div', [
          h(LinkContent as never, { attrs: { as: LayerLinkContent } }),
          h(LinkContainer as never, {
            attrs: { as: LayerLinkDialog, title: 'Local' },
          }),
        ]),
      )

      expect(root.querySelector('.dialog')?.getAttribute('title')).toBe('Local')
      destroy()
    })

    it('should update overridden attrs when the local title changes', async () => {
      const title = ref('Local')
      const { LinkContainer, LinkContent } = createLayerLink()
      const { root, destroy } = mountLink(() =>
        h('div', [
          h(LinkContent as never, { attrs: { as: LayerLinkContent } }),
          h(LinkContainer as never, {
            attrs: { as: LayerLinkDialog, title: title.value },
          }),
        ]),
      )

      expect(root.querySelector('.dialog')?.getAttribute('title')).toBe('Local')
      title.value = 'Updated'
      await nextTick()
      expect(
        (root.querySelector('.dialog') as HTMLElement).getAttribute('title'),
      ).toBe('Updated')
      destroy()
    })

    it('should forward local listeners onto :as', () => {
      const clicks: string[] = []
      const { LinkContainer, LinkContent } = createLayerLink()
      const { root, destroy } = mountLink(() =>
        h('div', [
          h(LinkContent as never, { attrs: { as: LayerLinkContent } }),
          h(LinkContainer as never, {
            attrs: { as: LayerLinkDialog },
            on: { click: () => clicks.push('clicked') },
          }),
        ]),
      )

      ;(root.querySelector('.dialog') as HTMLElement).click()
      expect(clicks).toEqual(['clicked'])
      destroy()
    })

    it('should let present local slots override projected slots', () => {
      const { LinkContainer, LinkContent } = createLayerLink()
      const { root, destroy } = mountLink(() =>
        h('div', [
          h(LinkContent as never, { attrs: { as: LayerLinkContent } }),
          h(LinkContainer as never, {
            attrs: { as: LayerLinkDialog },
            scopedSlots: {
              default: () => h('p', { class: 'local-default' }, 'Local body'),
              footer: () => h('button', { class: 'local-footer' }, 'Local'),
            },
          }),
        ]),
      )

      expect(root.querySelector('.local-default')?.textContent).toBe(
        'Local body',
      )
      expect(root.querySelector('.local-footer')?.textContent).toBe('Local')
      expect(root.querySelector('.projected-default')).toBeNull()
      expect(root.querySelector('.projected-footer')).toBeNull()
      destroy()
    })

    it('should expose peeled container props via getLinkProp', async () => {
      const { LinkContainer, LinkContent, getLinkProp } = createLayerLink()
      const { root, destroy } = mountLink(() =>
        h('div', [
          h(LinkContent as never, { attrs: { as: LayerLinkContent } }),
          h(LinkContainer as never, { attrs: { as: LayerLinkDialog } }),
          h('span', { class: 'link-title' }, getLinkProp('title', '')),
          h(
            'span',
            { class: 'link-missing' },
            getLinkProp('missing', 'fallback'),
          ),
          h('span', { class: 'link-narrow' }, String(getLinkProp('width'))),
        ]),
      )
      await nextTick()

      expect(root.querySelector('.link-title')?.textContent).toBe('FromDefine')
      expect(root.querySelector('.link-missing')?.textContent).toBe('fallback')
      expect(root.querySelector('.link-narrow')?.textContent).toBe('undefined')
      destroy()
    })

    it('should project container props and slots from a .vue template host', async () => {
      const { root, destroy } = mountLink(() =>
        h(LayerLinkProjectionHost as never),
      )
      await nextTick()

      expect(root.querySelector('.dialog')?.getAttribute('title')).toBe(
        'FromDefine',
      )
      expect(root.querySelector('.projected-default')?.textContent).toBe(
        'Projected',
      )
      expect(root.querySelector('.projected-footer')?.textContent).toBe('Save')
      expect(root.querySelector('.link-title')?.textContent).toBe('FromDefine')
      destroy()
    })

    it('should let a local template slot override the projected slot', () => {
      const { root, destroy } = mountLink(() =>
        h(LayerLinkLocalSlotHost as never, { props: { showFooter: true } }),
      )

      expect(root.querySelector('.form')?.textContent).toBe('form')
      expect(root.querySelector('.local-footer')?.textContent).toBe('Local')
      expect(root.querySelector('.projected-footer')).toBeNull()
      destroy()
    })

    it('should let an empty local template slot drop the projection', () => {
      // Same behavior as Vue 3 from a real .vue template: the declared local
      // slot wins over the projection even when its content is conditionally
      // empty. Do not emulate Vue 2's resolveSlots comment filtering here.
      const { root, destroy } = mountLink(() =>
        h(LayerLinkLocalSlotHost as never, { props: { showFooter: false } }),
      )

      expect(root.querySelector('.local-footer')).toBeNull()
      expect(root.querySelector('.projected-footer')).toBeNull()
      destroy()
    })

    it('should expose the inner :as instance on container', () => {
      const { LinkContainer } = createLayerLink()
      const containerRef = ref<{ container: unknown } | null>(null)
      const { destroy } = mountLink(() =>
        h(LinkContainer as never, {
          attrs: { as: LayerLinkDialog },
          ref: containerRef,
        }),
      )

      expect(containerRef.value?.container).toBeTruthy()
      destroy()
    })

    it('should render nothing when :as is missing', () => {
      withSilencedVueWarn(() => {
        const { LinkContainer } = createLayerLink()
        const container = new Vue(LinkContainer as never).$mount()
        expect(container.$el.nodeType).toBe(8)
        container.$destroy()
      })
    })
  })

  describe('LinkSlot', () => {
    it('should render the projected named slot when LinkContent has defined it', () => {
      const { LinkContent, LinkSlot } = createLayerLink()
      const { root, destroy } = mountLink(() =>
        h('div', [
          h(LinkContent as never, { attrs: { as: LayerLinkContent } }),
          h(LinkSlot as never, { attrs: { name: 'footer' } }),
        ]),
      )

      expect(root.querySelector('.projected-footer')?.textContent).toBe('Save')
      destroy()
    })

    it('should fall back to the default slot when the projected name is missing', () => {
      const { LinkSlot } = createLayerLink()
      const { root, destroy } = mountLink(() =>
        h('div', [
          h(LinkSlot as never, { attrs: { name: 'footer' } }, [
            h('span', { class: 'slot-fallback' }, 'Fallback'),
          ]),
        ]),
      )

      expect(root.querySelector('.slot-fallback')?.textContent).toBe('Fallback')
      destroy()
    })

    it('should render nothing when neither the projected slot nor the default slot is present', () => {
      const { LinkSlot } = createLayerLink()
      const { root, destroy } = mountLink(() =>
        h('div', [h(LinkSlot as never, { attrs: { name: 'footer' } })]),
      )

      expect(root.querySelector('.projected-footer')).toBeNull()
      expect(root.querySelector('.slot-fallback')).toBeNull()
      expect(root.textContent).toBe('')
      destroy()
    })

    it('should read the projected slot from inside a local LinkContainer slot', () => {
      const { LinkContainer, LinkContent, LinkSlot } = createLayerLink()
      const { root, destroy } = mountLink(() =>
        h('div', [
          h(LinkContent as never, { attrs: { as: LayerLinkContent } }),
          h(LinkContainer as never, {
            attrs: { as: LayerLinkDialog },
            scopedSlots: {
              footer: () =>
                h(LinkSlot as never, { attrs: { name: 'footer' } }),
            },
          }),
        ]),
      )

      expect(root.querySelector('.projected-footer')?.textContent).toBe('Save')
      destroy()
    })
  })
})
