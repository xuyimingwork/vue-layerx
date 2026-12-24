import Vue, { defineComponent, h, nextTick, ref } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { createLayerLink, defineLayer } from 'vue-layerx'
import LayerLinkContent from '../fixtures/layer-link-content.vue'
import LayerLinkDialog from '../fixtures/layer-link-dialog.vue'
import LayerLinkLocalSlotHost from '../fixtures/layer-link-local-slot-host.vue'
import LayerLinkTemplateContent from '../fixtures/layer-link-template-content.vue'

function globalComponents(): Record<string, unknown> {
  return (Vue as unknown as { options: { components: Record<string, unknown> } })
    .options.components
}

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

describe('createLayerLink (Vue 2.7)', () => {
  describe('LinkContent', () => {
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

    it('should expose peeled container props and slots via getLink', async () => {
      const { LinkContainer, LinkContent, getLink } = createLayerLink()
      const empty = createLayerLink()
      expect(empty.getLink().props).toEqual({})
      expect(empty.getLink().slots).toEqual({})

      const { root, destroy } = mountLink(() =>
        h('div', [
          h(LinkContent as never, { attrs: { as: LayerLinkContent } }),
          h(LinkContainer as never, { attrs: { as: LayerLinkDialog } }),
          h('span', { class: 'link-title' }, String(getLink().props.title)),
          h(
            'span',
            { class: 'link-missing' },
            String(getLink().props.missing),
          ),
          h(
            'span',
            { class: 'link-footer-exists' },
            typeof getLink().slots.footer,
          ),
          h(
            'span',
            { class: 'link-actions-exists' },
            typeof getLink().slots.actions,
          ),
        ]),
      )
      await nextTick()

      expect(root.querySelector('.link-title')?.textContent).toBe('FromDefine')
      expect(root.querySelector('.link-missing')?.textContent).toBe('undefined')
      expect(root.querySelector('.link-footer-exists')?.textContent).toBe(
        'function',
      )
      expect(root.querySelector('.link-actions-exists')?.textContent).toBe(
        'undefined',
      )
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

    it('should still pass the :as slot scope to the local default slot', () => {
      const { LinkContainer, LinkContent } = createLayerLink()
      const ScopedDialog = defineComponent({
        name: 'ScopedDialog',
        props: { title: String },
        setup(_props, { slots }) {
          return () =>
            h(
              'section',
              { class: 'scoped-dialog' },
              slots.default?.({ ok: true }),
            )
        },
      })
      const { root, destroy } = mountLink(() =>
        h('div', [
          h(LinkContent as never, { attrs: { as: LayerLinkContent } }),
          h(LinkContainer as never, {
            attrs: { as: ScopedDialog },
            scopedSlots: {
              default: (scope: { ok: boolean }) =>
                h('span', { class: 'scope-merged' }, scope.ok ? 'ok' : 'no'),
            },
          }),
        ]),
      )

      expect(root.querySelector('.scope-merged')?.textContent).toBe('ok')
      destroy()
    })
  })

  describe('template content projection', () => {
    it('should deliver LayerTemplate slots to LinkContainer and LinkSlot', async () => {
      const { LinkContainer, LinkContent, LinkSlot, getLinkProp } =
        createLayerLink()
      const { root, destroy } = mountLink(() =>
        h('div', [
          h(LinkContent as never, { attrs: { as: LayerLinkTemplateContent } }),
          h(LinkContainer as never, { attrs: { as: LayerLinkDialog } }),
          h(LinkSlot as never, { attrs: { name: 'actions' } }),
          h(
            'span',
            { class: 'link-title' },
            String(getLinkProp('title', '')),
          ),
        ]),
      )
      await nextTick()

      expect(root.querySelector('.dialog .template-footer')?.textContent).toBe(
        'Reset',
      )
      expect(root.querySelector('.template-action')?.textContent).toBe('Action')
      expect(root.querySelectorAll('.template-action')).toHaveLength(1)
      expect(root.querySelector('.dialog')?.getAttribute('title')).toBe(
        'FromTemplate',
      )
      expect(root.querySelector('.link-title')?.textContent).toBe('FromTemplate')
      destroy()
    })

    it('should sync LinkContainer and getLinkProp when reactive defineLayer updates', async () => {
      const userId = ref('1')
      const { LinkContainer, LinkContent, getLinkProp } = createLayerLink()
      const { root, destroy } = mountLink(() =>
        h('div', [
          h(LinkContent as never, {
            attrs: { as: LayerLinkTemplateContent, userId: userId.value },
          }),
          h(LinkContainer as never, { attrs: { as: LayerLinkDialog } }),
          h(
            'span',
            { class: 'link-title' },
            String(getLinkProp('title', '')),
          ),
        ]),
      )
      await nextTick()

      expect(root.querySelector('.dialog')?.getAttribute('title')).toBe(
        'FromTemplate:1',
      )
      expect(root.querySelector('.link-title')?.textContent).toBe(
        'FromTemplate:1',
      )

      userId.value = '2'
      await nextTick()

      expect(root.querySelector('.dialog')?.getAttribute('title')).toBe(
        'FromTemplate:2',
      )
      expect(root.querySelector('.link-title')?.textContent).toBe(
        'FromTemplate:2',
      )
      destroy()
    })
  })

  describe('string component names', () => {
    it('should resolve registered component names for LinkContent and LinkContainer :as', async () => {
      Vue.component('LayerLinkContent', LayerLinkContent)
      Vue.component('LayerLinkDialog', LayerLinkDialog)
      const { LinkContainer, LinkContent, getLinkProp } = createLayerLink()
      const { root, destroy } = mountLink(() =>
        h('div', [
          h(LinkContent as never, { attrs: { as: 'LayerLinkContent' } }),
          h(LinkContainer as never, { attrs: { as: 'layer-link-dialog' } }),
          h(
            'span',
            { class: 'link-title' },
            String(getLinkProp('title', '')),
          ),
        ]),
      )

      try {
        await nextTick()

        expect(root.querySelector('.form')?.textContent).toBe('form')
        expect(root.querySelector('.dialog')?.getAttribute('title')).toBe(
          'FromDefine',
        )
        expect(root.querySelector('.projected-footer')?.textContent).toBe('Save')
        expect(root.querySelector('.link-title')?.textContent).toBe(
          'FromDefine',
        )
      } finally {
        destroy()
        delete globalComponents().LayerLinkContent
        delete globalComponents().LayerLinkDialog
      }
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

    it('should render multiple fallback nodes without a Vue 2 multiple-root warning', () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {})
      try {
        const { LinkSlot } = createLayerLink()
        const { root, destroy } = mountLink(() =>
          h('div', [
            h(LinkSlot as never, { attrs: { name: 'footer' } }, [
              h('span', { class: 'slot-fallback-a' }, 'A'),
              h('span', { class: 'slot-fallback-b' }, 'B'),
            ]),
          ]),
        )

        expect(root.querySelector('.slot-fallback-a')?.textContent).toBe('A')
        expect(root.querySelector('.slot-fallback-b')?.textContent).toBe('B')
        expect(
          error.mock.calls.some((args) =>
            String(args[0]).includes('Multiple root nodes'),
          ),
        ).toBe(false)
        destroy()
      } finally {
        error.mockRestore()
      }
    })
  })

  // Full matrix lives in tests-vue3; Vue 2 pins the key path only.
  describe('define projection lifecycle', () => {
    const ContentWithoutDefine = defineComponent({
      name: 'ContentWithoutDefine',
      setup() {
        return () => h('div', { class: 'content-without-define' }, 'B')
      },
    })

    function mountProjection(as: { value: unknown }) {
      const { LinkContainer, LinkContent, LinkSlot, getLinkProp } =
        createLayerLink()
      return mountLink(() =>
        h('div', [
          h(LinkContent as never, { attrs: { as: as.value } }),
          h(LinkContainer as never, { attrs: { as: LayerLinkDialog } }),
          h(LinkSlot as never, { attrs: { name: 'footer' } }),
          h(
            'span',
            { class: 'link-title' },
            String(getLinkProp('title', '')),
          ),
        ]),
      )
    }

    it('should clear projected define when LinkContent :as becomes undefined', async () => {
      const as = ref<unknown>(LayerLinkContent)
      const { root, destroy } = mountProjection(as)
      await nextTick()

      expect(root.querySelector('.form')?.textContent).toBe('form')
      expect(root.querySelector('.dialog')?.getAttribute('title')).toBe(
        'FromDefine',
      )
      expect(root.querySelector('.projected-footer')?.textContent).toBe('Save')
      expect(root.querySelector('.link-title')?.textContent).toBe('FromDefine')

      as.value = undefined
      await nextTick()

      expect(root.querySelector('.form')).toBeNull()
      expect(root.querySelector('.dialog')?.getAttribute('title')).toBeNull()
      expect(root.querySelector('.projected-footer')).toBeNull()
      expect(root.querySelector('.projected-default')).toBeNull()
      expect(root.querySelector('.link-title')?.textContent).toBe('')
      destroy()
    })

    it('should clear projected define when LinkContent :as switches to content without defineLayer', async () => {
      const as = ref<unknown>(LayerLinkContent)
      const { root, destroy } = mountProjection(as)
      await nextTick()

      expect(root.querySelector('.dialog')?.getAttribute('title')).toBe(
        'FromDefine',
      )
      expect(root.querySelector('.link-title')?.textContent).toBe('FromDefine')

      as.value = ContentWithoutDefine
      await nextTick()

      expect(root.querySelector('.content-without-define')?.textContent).toBe(
        'B',
      )
      expect(root.querySelector('.dialog')?.getAttribute('title')).toBeNull()
      expect(root.querySelector('.projected-footer')).toBeNull()
      expect(root.querySelector('.link-title')?.textContent).toBe('')
      destroy()
    })
  })

  describe('keep-alive projection lifecycle', () => {
    it('should clear projected define when a cached LinkContent deactivates to content without defineLayer and restore it on activation', async () => {
      const BareContent = defineComponent({
        name: 'KeepAliveBareContent',
        setup() {
          return () => h('div', { class: 'keep-alive-bare' }, 'bare')
        },
      })
      const page = ref<'detail' | 'bare'>('detail')
      const pages = { detail: LayerLinkTemplateContent, bare: BareContent }
      const { LinkContainer, LinkContent, LinkSlot, getLinkProp } =
        createLayerLink()
      const { root, destroy } = mountLink(() =>
        h('div', [
          h('keep-alive', [
            h(LinkContent as never, {
              key: page.value,
              attrs: { as: pages[page.value] },
            }),
          ]),
          h(LinkContainer as never, { attrs: { as: LayerLinkDialog } }),
          h(LinkSlot as never, { attrs: { name: 'footer' } }),
          h(
            'span',
            { class: 'link-title' },
            String(getLinkProp('title', '')),
          ),
        ]),
      )
      await nextTick()

      expect(root.querySelector('.link-title')?.textContent).toBe('FromTemplate')
      expect(root.querySelector('.dialog')?.getAttribute('title')).toBe(
        'FromTemplate',
      )
      expect(root.querySelector('.template-footer')?.textContent).toBe('Reset')

      page.value = 'bare'
      await nextTick()

      expect(root.querySelector('.keep-alive-bare')?.textContent).toBe('bare')
      expect(root.querySelector('.link-title')?.textContent).toBe('')
      expect(root.querySelector('.dialog')?.getAttribute('title')).toBeNull()
      expect(root.querySelector('.template-footer')).toBeNull()

      page.value = 'detail'
      await nextTick()

      expect(root.querySelector('.link-title')?.textContent).toBe('FromTemplate')
      expect(root.querySelector('.dialog')?.getAttribute('title')).toBe(
        'FromTemplate',
      )
      expect(root.querySelector('.template-footer')?.textContent).toBe('Reset')

      destroy()
    })
  })
})
