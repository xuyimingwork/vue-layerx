import {
  defineComponent,
  h,
  isRef,
  KeepAlive,
  nextTick,
  ref,
  shallowRef,
  watch,
} from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createLayerLink, defineLayer } from 'vue-layerx'
import LayerLinkContent from '../fixtures/layer-link-content.vue'
import LayerLinkDialog from '../fixtures/layer-link-dialog.vue'
import LayerLinkKeepAliveHost from '../fixtures/layer-link-keep-alive-host.vue'
import LayerLinkLocalSlotHost from '../fixtures/layer-link-local-slot-host.vue'
import LayerLinkProjectionHost from '../fixtures/layer-link-projection-host.vue'
import LayerLinkPropContent from '../fixtures/layer-link-prop-content.vue'
import LayerLinkTemplateContent from '../fixtures/layer-link-template-content.vue'

function mountLink(
  render: () => unknown,
  options?: Parameters<typeof mount>[1],
) {
  return mount(
    defineComponent({
      setup() {
        return render
      },
    }),
    options,
  )
}

/** Probe: records prop values; renders `got-ref` when `message` is a Ref. */
function createNestedRefDialog() {
  const seen: unknown[] = []
  const Dialog = defineComponent({
    name: 'NestedRefProbeDialog',
    props: { message: null },
    setup(props) {
      watch(
        () => props.message,
        (value) => {
          seen.push(value)
        },
        { immediate: true },
      )
      return () =>
        h(
          'span',
          { class: 'msg' },
          isRef(props.message) ? 'got-ref' : String(props.message),
        )
    },
  })
  return { Dialog, seen }
}

/** Assert nested Ref is passed through as-is and changing `.value` does not re-push props. */
async function expectNestedRefPassThrough(
  wrapper: ReturnType<typeof mountLink>,
  seen: unknown[],
  message: { value: string },
) {
  expect(wrapper.get('.msg').text()).toBe('got-ref')
  const refHits = seen.filter((value) => isRef(value))
  expect(refHits.length).toBeGreaterThanOrEqual(1)
  expect(refHits[refHits.length - 1]).toBe(message)

  const before = seen.length
  message.value = 'b'
  await nextTick()
  expect(wrapper.get('.msg').text()).toBe('got-ref')
  expect(seen.some((value) => value === 'b')).toBe(false)
  expect(seen).toHaveLength(before)
}

describe('createLayerLink', () => {
  describe('LinkContent', () => {
    it('should render the :as root when LinkContent is mounted', () => {
      const { LinkContent } = createLayerLink()

      const wrapper = mountLink(() => h(LinkContent, { as: LayerLinkContent }))

      expect(wrapper.get('.form').text()).toBe('form')
      wrapper.unmount()
    })

    it('should expose the inner :as instance on content', () => {
      const { LinkContent } = createLayerLink()
      const contentRef = ref<{ content: unknown } | null>(null)

      const wrapper = mountLink(() =>
        h(LinkContent, { as: LayerLinkContent, ref: contentRef }),
      )

      expect(contentRef.value?.content).toBeTruthy()
      wrapper.unmount()
    })

    it('should render nothing when :as is missing', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      const { LinkContent } = createLayerLink()
      const wrapper = mount(LinkContent)

      expect(wrapper.html()).toBe('')
      warn.mockRestore()
      wrapper.unmount()
    })

    it('should render the vnode type when LinkContent :as is a VNode', () => {
      const { LinkContent } = createLayerLink()

      const wrapper = mountLink(() =>
        h(LinkContent, { as: h(LayerLinkPropContent, { userId: '42' }) }),
      )

      expect(wrapper.get('.form').text()).toBe('42')
      wrapper.unmount()
    })

    it('should keep vnode props and project defineLayer when LinkContent :as is a VNode', () => {
      const { LinkContainer, LinkContent } = createLayerLink()

      const wrapper = mountLink(() =>
        h('div', [
          h(LinkContent, { as: h(LayerLinkPropContent, { userId: '42' }) }),
          h(LinkContainer, { as: LayerLinkDialog }),
        ]),
      )

      expect(wrapper.get('.form').text()).toBe('42')
      expect(wrapper.get('.dialog').attributes('title')).toBe('FromVNode:42')
      wrapper.unmount()
    })

    it('should let LinkContent attrs override vnode props when :as is a VNode', () => {
      const { LinkContainer, LinkContent } = createLayerLink()

      const wrapper = mountLink(() =>
        h('div', [
          h(LinkContent, {
            as: h(LayerLinkPropContent, { userId: '42' }),
            userId: '99',
          }),
          h(LinkContainer, { as: LayerLinkDialog }),
        ]),
      )

      expect(wrapper.get('.form').text()).toBe('99')
      expect(wrapper.get('.dialog').attributes('title')).toBe('FromVNode:99')
      wrapper.unmount()
    })

    it('should merge the vnode ref with the inner content ref when LinkContent :as is a VNode', () => {
      const { LinkContent } = createLayerLink()
      const contentRef = ref<{ content: { userId?: string } | null } | null>(
        null,
      )
      let vnodeInstance: { userId?: string } | null = null

      const wrapper = mountLink(() =>
        h(LinkContent, {
          as: h(LayerLinkPropContent, {
            userId: '42',
            ref: (el: unknown) => {
              vnodeInstance = el as { userId?: string } | null
            },
          }),
          ref: contentRef,
        }),
      )

      expect(contentRef.value?.content).toBeTruthy()
      expect(vnodeInstance).toBeTruthy()
      expect(contentRef.value?.content).toBe(vnodeInstance)
      wrapper.unmount()
    })

    it('should invoke vnode hooks when LinkContent :as is a VNode', () => {
      const { LinkContent } = createLayerLink()
      let mounted = 0

      const wrapper = mountLink(() =>
        h(LinkContent, {
          as: h(LayerLinkPropContent, {
            userId: '42',
            onVnodeMounted: () => {
              mounted += 1
            },
          }),
        }),
      )

      expect(wrapper.get('.form').text()).toBe('42')
      expect(mounted).toBe(1)
      wrapper.unmount()
    })
  })

  describe('LinkContainer', () => {
    it('should project defineLayer container props and slots onto :as when LinkContent is mounted', () => {
      const { LinkContainer, LinkContent } = createLayerLink()

      const wrapper = mountLink(() =>
        h('div', [
          h(LinkContent, { as: LayerLinkContent }),
          h(LinkContainer, { as: LayerLinkDialog }),
        ]),
      )

      expect(wrapper.get('.dialog').attributes('title')).toBe('FromDefine')
      expect(wrapper.get('.projected-default').text()).toBe('Projected')
      expect(wrapper.get('.projected-footer').text()).toBe('Save')
      wrapper.unmount()
    })

    it('should let local attrs override projected props', () => {
      const { LinkContainer, LinkContent } = createLayerLink()

      const wrapper = mountLink(() =>
        h('div', [
          h(LinkContent, { as: LayerLinkContent }),
          h(LinkContainer, { as: LayerLinkDialog, title: 'Local' }),
        ]),
      )

      expect(wrapper.get('.dialog').attributes('title')).toBe('Local')
      wrapper.unmount()
    })

    it('should update overridden attrs when the local title changes', async () => {
      const title = ref('Local')
      const { LinkContainer, LinkContent } = createLayerLink()

      const wrapper = mountLink(() =>
        h('div', [
          h(LinkContent, { as: LayerLinkContent }),
          h(LinkContainer, { as: LayerLinkDialog, title: title.value }),
        ]),
      )

      expect(wrapper.get('.dialog').attributes('title')).toBe('Local')
      title.value = 'Updated'
      await nextTick()
      expect(wrapper.get('.dialog').attributes('title')).toBe('Updated')
      wrapper.unmount()
    })

    it('should forward local listeners onto :as', async () => {
      const clicks: string[] = []
      const { LinkContainer, LinkContent } = createLayerLink()

      const wrapper = mountLink(() =>
        h('div', [
          h(LinkContent, { as: LayerLinkContent }),
          h(LinkContainer, {
            as: LayerLinkDialog,
            onClick: () => clicks.push('clicked'),
          }),
        ]),
      )

      await wrapper.get('.dialog').trigger('click')
      expect(clicks).toEqual(['clicked'])
      wrapper.unmount()
    })

    it('should let present local slots override projected slots', () => {
      const { LinkContainer, LinkContent } = createLayerLink()

      const wrapper = mountLink(() =>
        h('div', [
          h(LinkContent, { as: LayerLinkContent }),
          h(
            LinkContainer,
            { as: LayerLinkDialog },
            {
              default: () => h('p', { class: 'local-default' }, 'Local body'),
              footer: () => h('button', { class: 'local-footer' }, 'Local'),
            },
          ),
        ]),
      )

      expect(wrapper.get('.local-default').text()).toBe('Local body')
      expect(wrapper.get('.local-footer').text()).toBe('Local')
      expect(wrapper.find('.projected-default').exists()).toBe(false)
      expect(wrapper.find('.projected-footer').exists()).toBe(false)
      wrapper.unmount()
    })

    it('should expose peeled container props via getLinkProp', async () => {
      const { LinkContainer, LinkContent, getLinkProp } = createLayerLink()

      const wrapper = mountLink(() =>
        h('div', [
          h(LinkContent, { as: LayerLinkContent }),
          h(LinkContainer, { as: LayerLinkDialog }),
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

      expect(wrapper.get('.link-title').text()).toBe('FromDefine')
      expect(wrapper.get('.link-missing').text()).toBe('fallback')
      expect(wrapper.get('.link-narrow').text()).toBe('undefined')
      wrapper.unmount()
    })

    it('should pass null getLinkProp through without applying the default', async () => {
      const { LinkContainer, LinkContent, getLinkProp } = createLayerLink()
      const NullTitleContent = defineComponent({
        name: 'NullTitleContent',
        setup() {
          defineLayer({ props: { title: null } })
          return () => h('span', { class: 'null-content' }, 'content')
        },
      })

      const wrapper = mountLink(() =>
        h('div', [
          h(LinkContent, { as: NullTitleContent }),
          h(LinkContainer, { as: LayerLinkDialog }),
          h(
            'span',
            { class: 'link-null' },
            String(getLinkProp('title', 'fallback')),
          ),
        ]),
      )
      await nextTick()

      expect(wrapper.get('.link-null').text()).toBe('null')
      wrapper.unmount()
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

      const wrapper = mountLink(() =>
        h('div', [
          h(LinkContent, { as: LayerLinkContent }),
          h(
            LinkContainer,
            { as: ScopedDialog },
            {
              default: (scope: { ok: boolean }) =>
                h(
                  'span',
                  { class: 'scope-merged' },
                  scope.ok ? 'ok' : 'no',
                ),
            },
          ),
        ]),
      )

      expect(wrapper.get('.scope-merged').text()).toBe('ok')
      wrapper.unmount()
    })

    it('should project container props and slots from a .vue template host', async () => {
      const wrapper = mount(LayerLinkProjectionHost)
      await nextTick()

      expect(wrapper.get('.dialog').attributes('title')).toBe('FromDefine')
      expect(wrapper.get('.projected-default').text()).toBe('Projected')
      expect(wrapper.get('.projected-footer').text()).toBe('Save')
      expect(wrapper.get('.link-title').text()).toBe('FromDefine')
      wrapper.unmount()
    })

    it('should let a local template slot override the projected slot', () => {
      const wrapper = mount(LayerLinkLocalSlotHost, {
        props: { showFooter: true },
      })

      expect(wrapper.get('.form').text()).toBe('form')
      expect(wrapper.get('.local-footer').text()).toBe('Local')
      expect(wrapper.find('.projected-footer').exists()).toBe(false)
      wrapper.unmount()
    })

    it('should let an empty local template slot drop the projection', () => {
      // A declared local slot wins over the projection even when its template
      // content is conditionally empty. Pin this from a real .vue template
      // instead of hand-built comment vnodes: probing slot output to emulate
      // Vue 2 resolveSlots is not safe (slot renders can have side effects,
      // especially under Vue 3 / Vapor).
      const wrapper = mount(LayerLinkLocalSlotHost, {
        props: { showFooter: false },
      })

      expect(wrapper.find('.local-footer').exists()).toBe(false)
      expect(wrapper.find('.projected-footer').exists()).toBe(false)
      wrapper.unmount()
    })

    it('should expose the inner :as instance on container', () => {
      const { LinkContainer } = createLayerLink()
      const containerRef = ref<{ container: unknown } | null>(null)

      const wrapper = mountLink(() =>
        h(LinkContainer, { as: LayerLinkDialog, ref: containerRef }),
      )

      expect(containerRef.value?.container).toBeTruthy()
      wrapper.unmount()
    })

    it('should render nothing when :as is missing', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      const { LinkContainer } = createLayerLink()
      const wrapper = mount(LinkContainer)

      expect(wrapper.html()).toBe('')
      warn.mockRestore()
      wrapper.unmount()
    })

    it('should keep vnode props when LinkContainer :as is a VNode', () => {
      const { LinkContainer } = createLayerLink()

      const wrapper = mountLink(() =>
        h(LinkContainer, { as: h(LayerLinkDialog, { title: 'FromVNode' }) }),
      )

      expect(wrapper.get('.dialog').attributes('title')).toBe('FromVNode')
      wrapper.unmount()
    })

    it('should project defineLayer onto a vnode :as when LinkContainer is mounted', () => {
      const { LinkContainer, LinkContent } = createLayerLink()

      const wrapper = mountLink(() =>
        h('div', [
          h(LinkContent, { as: LayerLinkContent }),
          h(LinkContainer, { as: h(LayerLinkDialog, { title: 'FromVNode' }) }),
        ]),
      )

      expect(wrapper.get('.dialog').attributes('title')).toBe('FromDefine')
      expect(wrapper.get('.projected-footer').text()).toBe('Save')
      wrapper.unmount()
    })
  })

  describe('template content projection', () => {
    it('should deliver LayerTemplate slots to LinkContainer and LinkSlot', async () => {
      const { LinkContainer, LinkContent, LinkSlot, getLinkProp } =
        createLayerLink()

      const wrapper = mountLink(() =>
        h('div', [
          h(LinkContent, { as: LayerLinkTemplateContent }),
          h(LinkContainer, { as: LayerLinkDialog }),
          h(LinkSlot, { name: 'actions' }),
          h('span', { class: 'link-title' }, getLinkProp('title', '')),
        ]),
      )
      await nextTick()

      expect(wrapper.get('.dialog .template-footer').text()).toBe('Reset')
      expect(wrapper.get('.template-action').text()).toBe('Action')
      expect(wrapper.findAll('.template-action')).toHaveLength(1)
      expect(wrapper.get('.dialog').attributes('title')).toBe('FromTemplate')
      expect(wrapper.get('.link-title').text()).toBe('FromTemplate')
      wrapper.unmount()
    })

    it('should sync LinkContainer and getLinkProp when reactive defineLayer updates', async () => {
      const { LinkContainer, LinkContent, getLinkProp } = createLayerLink()
      const userId = ref('1')

      const wrapper = mountLink(() =>
        h('div', [
          h(LinkContent, {
            as: LayerLinkTemplateContent,
            userId: userId.value,
          }),
          h(LinkContainer, { as: LayerLinkDialog }),
          h('span', { class: 'link-title' }, getLinkProp('title', '')),
        ]),
      )
      await nextTick()

      expect(wrapper.get('.dialog').attributes('title')).toBe('FromTemplate:1')
      expect(wrapper.get('.link-title').text()).toBe('FromTemplate:1')

      userId.value = '2'
      await nextTick()

      expect(wrapper.get('.dialog').attributes('title')).toBe('FromTemplate:2')
      expect(wrapper.get('.link-title').text()).toBe('FromTemplate:2')
      wrapper.unmount()
    })
  })

  describe('string component names', () => {
    it('should resolve registered component names for LinkContent and LinkContainer :as', async () => {
      const { LinkContainer, LinkContent, getLinkProp } = createLayerLink()

      const wrapper = mountLink(
        () =>
          h('div', [
            h(LinkContent, { as: 'LayerLinkContent' }),
            h(LinkContainer, { as: 'layer-link-dialog' }),
            h('span', { class: 'link-title' }, getLinkProp('title', '')),
          ]),
        {
          global: {
            components: { LayerLinkContent, LayerLinkDialog },
          },
        },
      )
      await nextTick()

      expect(wrapper.get('.form').text()).toBe('form')
      expect(wrapper.get('.dialog').attributes('title')).toBe('FromDefine')
      expect(wrapper.get('.projected-footer').text()).toBe('Save')
      expect(wrapper.get('.link-title').text()).toBe('FromDefine')
      wrapper.unmount()
    })
  })

  describe('getLink', () => {
    it('should expose peeled container props and slots as a whole', async () => {
      const { LinkContainer, LinkContent, getLink } = createLayerLink()

      const snapshot = createLayerLink()
      expect(snapshot.getLink().props).toEqual({})
      expect(snapshot.getLink().slots).toEqual({})

      const wrapper = mountLink(() =>
        h('div', [
          h(LinkContent, { as: LayerLinkContent }),
          h(LinkContainer, { as: LayerLinkDialog }),
          h('span', { class: 'link-title' }, String(getLink().props.title)),
          h(
            'span',
            { class: 'link-missing' },
            String(getLink().props.missing),
          ),
          h(
            'span',
            { class: 'link-footer-exists' },
            String(typeof getLink().slots.footer),
          ),
          h(
            'span',
            { class: 'link-actions-exists' },
            String(typeof getLink().slots.actions),
          ),
          h('div', { class: 'link-direct-slot' }, [
            getLink().slots.footer?.(),
          ]),
        ]),
      )
      await nextTick()

      expect(wrapper.get('.link-title').text()).toBe('FromDefine')
      expect(wrapper.get('.link-missing').text()).toBe('undefined')
      expect(wrapper.get('.link-footer-exists').text()).toBe('function')
      expect(wrapper.get('.link-actions-exists').text()).toBe('undefined')
      expect(wrapper.get('.link-direct-slot .projected-footer').text()).toBe(
        'Save',
      )
      wrapper.unmount()
    })

    it('should stay reactive when a stored getLink() result is read after defineLayer updates', async () => {
      const { LinkContainer, LinkContent, getLink } = createLayerLink()
      const userId = ref('1')
      const link = getLink()

      const wrapper = mountLink(() =>
        h('div', [
          h(LinkContent, {
            as: LayerLinkTemplateContent,
            userId: userId.value,
          }),
          h(LinkContainer, { as: LayerLinkDialog }),
          h('span', { class: 'link-title' }, String(link.props.title)),
          h(
            'span',
            { class: 'link-has-actions' },
            String(Boolean(link.slots.actions)),
          ),
        ]),
      )
      await nextTick()

      expect(wrapper.get('.link-title').text()).toBe('FromTemplate:1')
      expect(wrapper.get('.link-has-actions').text()).toBe('true')

      userId.value = '2'
      await nextTick()

      expect(wrapper.get('.link-title').text()).toBe('FromTemplate:2')
      wrapper.unmount()
    })
  })

  describe('LinkSlot', () => {
    it('should render the projected named slot when LinkContent has defined it', () => {
      const { LinkContent, LinkSlot } = createLayerLink()

      const wrapper = mountLink(() =>
        h('div', [
          h(LinkContent, { as: LayerLinkContent }),
          h(LinkSlot, { name: 'footer' }),
        ]),
      )

      expect(wrapper.get('.projected-footer').text()).toBe('Save')
      wrapper.unmount()
    })

    it('should fall back to the default slot when the projected name is missing', () => {
      const { LinkSlot } = createLayerLink()

      const wrapper = mountLink(() =>
        h(LinkSlot, { name: 'footer' }, () =>
          h('span', { class: 'slot-fallback' }, 'Fallback'),
        ),
      )

      expect(wrapper.get('.slot-fallback').text()).toBe('Fallback')
      wrapper.unmount()
    })

    it('should keep an empty projected slot over the default fallback', () => {
      const EmptySlotContent = defineComponent({
        name: 'EmptySlotContent',
        setup() {
          defineLayer({
            slots: { footer: () => null },
          })
          return () => h('div', { class: 'empty-slot-content' }, 'content')
        },
      })
      const { LinkContent, LinkSlot } = createLayerLink()

      const wrapper = mountLink(() =>
        h('div', [
          h(LinkContent, { as: EmptySlotContent }),
          h(LinkSlot, { name: 'footer' }, () =>
            h('span', { class: 'slot-fallback' }, 'Fallback'),
          ),
        ]),
      )

      expect(wrapper.find('.slot-fallback').exists()).toBe(false)
      expect(wrapper.find('.empty-slot-content').exists()).toBe(true)
      wrapper.unmount()
    })

    it('should render nothing when neither the projected slot nor the default slot is present', () => {
      const { LinkSlot } = createLayerLink()

      const wrapper = mountLink(() =>
        h('div', [h(LinkSlot, { name: 'footer' })]),
      )

      expect(wrapper.find('.projected-footer').exists()).toBe(false)
      expect(wrapper.find('.slot-fallback').exists()).toBe(false)
      expect(wrapper.text()).toBe('')
      wrapper.unmount()
    })

    it('should read the projected slot from inside a local LinkContainer slot', () => {
      const { LinkContainer, LinkContent, LinkSlot } = createLayerLink()

      const wrapper = mountLink(() =>
        h('div', [
          h(LinkContent, { as: LayerLinkContent }),
          h(
            LinkContainer,
            { as: LayerLinkDialog },
            {
              footer: () => h(LinkSlot, { name: 'footer' }),
            },
          ),
        ]),
      )

      expect(wrapper.get('.projected-footer').text()).toBe('Save')
      wrapper.unmount()
    })
  })

  describe('define projection lifecycle', () => {
    const ContentWithoutDefine = defineComponent({
      name: 'ContentWithoutDefine',
      setup() {
        return () => h('div', { class: 'content-without-define' }, 'B')
      },
    })

    const ContentWithOtherDefine = defineComponent({
      name: 'ContentWithOtherDefine',
      setup() {
        defineLayer({ props: { title: 'OtherDefine' } })
        return () => h('div', { class: 'content-other-define' }, 'C')
      },
    })

    function mountProjection(as: { value: unknown }) {
      const { LinkContainer, LinkContent, LinkSlot, getLinkProp } =
        createLayerLink()
      const wrapper = mountLink(() =>
        h('div', [
          h(LinkContent, { as: as.value as never }),
          h(LinkContainer, { as: LayerLinkDialog }),
          h(LinkSlot, { name: 'footer' }),
          h('span', { class: 'link-title' }, String(getLinkProp('title', ''))),
        ]),
      )
      return { wrapper }
    }

    it('should clear projected define when LinkContent :as becomes undefined', async () => {
      const as = shallowRef<unknown>(LayerLinkContent)
      const { wrapper } = mountProjection(as)
      await nextTick()

      expect(wrapper.get('.form').text()).toBe('form')
      expect(wrapper.get('.dialog').attributes('title')).toBe('FromDefine')
      expect(wrapper.get('.projected-footer').text()).toBe('Save')
      expect(wrapper.get('.link-title').text()).toBe('FromDefine')

      as.value = undefined
      await nextTick()

      expect(wrapper.find('.form').exists()).toBe(false)
      expect(wrapper.get('.dialog').attributes('title')).toBeUndefined()
      expect(wrapper.find('.projected-footer').exists()).toBe(false)
      expect(wrapper.find('.projected-default').exists()).toBe(false)
      expect(wrapper.get('.link-title').text()).toBe('')
      wrapper.unmount()
    })

    it('should clear projected define when LinkContent unmounts while its host stays mounted', async () => {
      const show = ref(true)
      const { LinkContainer, LinkContent, LinkSlot, getLinkProp } =
        createLayerLink()
      const wrapper = mountLink(() =>
        h('div', [
          show.value ? h(LinkContent, { as: LayerLinkContent }) : null,
          h(LinkContainer, { as: LayerLinkDialog }),
          h(LinkSlot, { name: 'footer' }),
          h('span', { class: 'link-title' }, String(getLinkProp('title', ''))),
        ]),
      )
      await nextTick()

      expect(wrapper.get('.dialog').attributes('title')).toBe('FromDefine')
      expect(wrapper.get('.projected-footer').text()).toBe('Save')

      show.value = false
      await nextTick()

      expect(wrapper.find('.form').exists()).toBe(false)
      expect(wrapper.get('.dialog').attributes('title')).toBeUndefined()
      expect(wrapper.find('.projected-footer').exists()).toBe(false)
      expect(wrapper.get('.link-title').text()).toBe('')
      wrapper.unmount()
    })

    it('should clear projected define when LinkContent :as switches to content without defineLayer', async () => {
      const as = shallowRef<unknown>(LayerLinkContent)
      const { wrapper } = mountProjection(as)
      await nextTick()

      expect(wrapper.get('.dialog').attributes('title')).toBe('FromDefine')
      expect(wrapper.get('.link-title').text()).toBe('FromDefine')

      as.value = ContentWithoutDefine
      await nextTick()

      expect(wrapper.get('.content-without-define').text()).toBe('B')
      expect(wrapper.get('.dialog').attributes('title')).toBeUndefined()
      expect(wrapper.find('.projected-footer').exists()).toBe(false)
      expect(wrapper.get('.link-title').text()).toBe('')
      wrapper.unmount()
    })

    it('should replace projected define when LinkContent :as switches to another content with defineLayer', async () => {
      const as = shallowRef<unknown>(LayerLinkContent)
      const { wrapper } = mountProjection(as)
      await nextTick()

      expect(wrapper.get('.dialog').attributes('title')).toBe('FromDefine')

      as.value = ContentWithOtherDefine
      await nextTick()

      expect(wrapper.get('.content-other-define').text()).toBe('C')
      expect(wrapper.get('.dialog').attributes('title')).toBe('OtherDefine')
      expect(wrapper.find('.projected-footer').exists()).toBe(false)
      expect(wrapper.get('.link-title').text()).toBe('OtherDefine')
      wrapper.unmount()
    })
  })

  describe('nested Ref pass-through', () => {
    it('should pass nested Ref from defineLayer through as-is and not treat it as live', async () => {
      const message = ref('a')
      const { LinkContainer, LinkContent } = createLayerLink()
      const { Dialog, seen } = createNestedRefDialog()
      const Content = defineComponent({
        name: 'NestedRefDefineContent',
        setup() {
          defineLayer({ props: { message } })
          return () => h('span', { class: 'form' }, 'form')
        },
      })

      const wrapper = mountLink(() =>
        h('div', [
          h(LinkContent, { as: Content }),
          h(LinkContainer, { as: Dialog }),
        ]),
      )

      await expectNestedRefPassThrough(wrapper, seen, message)
      wrapper.unmount()
    })

    it('should pass nested Ref from a defineLayer getter through as-is', async () => {
      const message = ref('a')
      const { LinkContainer, LinkContent } = createLayerLink()
      const { Dialog, seen } = createNestedRefDialog()
      const Content = defineComponent({
        name: 'NestedRefDefineGetterContent',
        setup() {
          defineLayer(() => ({ props: { message } }))
          return () => h('span', { class: 'form' }, 'form')
        },
      })

      const wrapper = mountLink(() =>
        h('div', [
          h(LinkContent, { as: Content }),
          h(LinkContainer, { as: Dialog }),
        ]),
      )

      await expectNestedRefPassThrough(wrapper, seen, message)
      wrapper.unmount()
    })

    it('should pass nested Ref from LinkContainer local attrs through as-is', async () => {
      const message = ref('a')
      const { LinkContainer } = createLayerLink()
      const { Dialog, seen } = createNestedRefDialog()

      const wrapper = mountLink(() =>
        h(LinkContainer, { as: Dialog, message }),
      )

      await expectNestedRefPassThrough(wrapper, seen, message)
      wrapper.unmount()
    })

    it('should return nested Ref from getLinkProp as-is', async () => {
      const message = ref('a')
      const { LinkContainer, LinkContent, getLinkProp } = createLayerLink()
      const { Dialog } = createNestedRefDialog()
      const Content = defineComponent({
        name: 'NestedRefGetLinkPropContent',
        setup() {
          defineLayer({ props: { message } })
          return () => h('span', { class: 'form' }, 'form')
        },
      })

      const wrapper = mountLink(() =>
        h('div', [
          h(LinkContent, { as: Content }),
          h(LinkContainer, { as: Dialog }),
        ]),
      )
      await nextTick()

      expect(getLinkProp('message')).toBe(message)

      message.value = 'b'
      await nextTick()
      expect(getLinkProp('message')).toBe(message)
      wrapper.unmount()
    })
  })

  describe('keep-alive projection lifecycle', () => {
    it('should clear projected define when a cached LinkContent deactivates to content without defineLayer', async () => {
      const wrapper = mount(LayerLinkKeepAliveHost, {
        props: { page: 'detail' },
      })
      await nextTick()

      expect(wrapper.get('.link-title').text()).toBe('FromTemplate')
      expect(wrapper.get('.template-action').text()).toBe('Action')
      expect(wrapper.get('.template-footer').text()).toBe('Reset')
      expect(wrapper.get('.dialog').attributes('title')).toBe('FromTemplate')

      await wrapper.setProps({ page: 'bare' })
      await nextTick()

      expect(wrapper.get('.keep-alive-bare').text()).toBe('bare')
      expect(wrapper.get('.link-title').text()).toBe('')
      expect(wrapper.find('.template-action').exists()).toBe(false)
      expect(wrapper.find('.template-footer').exists()).toBe(false)
      expect(wrapper.get('.dialog').attributes('title')).toBeUndefined()

      await wrapper.setProps({ page: 'detail' })
      await nextTick()

      expect(wrapper.get('.link-title').text()).toBe('FromTemplate')
      expect(wrapper.get('.template-action').text()).toBe('Action')
      expect(wrapper.get('.template-footer').text()).toBe('Reset')
      expect(wrapper.get('.dialog').attributes('title')).toBe('FromTemplate')

      wrapper.unmount()
    })

    it('should swap projected define between KeepAlive-cached contents that both call defineLayer', async () => {
      const wrapper = mount(LayerLinkKeepAliveHost, {
        props: { page: 'a' },
      })
      await nextTick()

      expect(wrapper.get('.link-title').text()).toBe('TitleA')
      expect(wrapper.get('.dialog').attributes('title')).toBe('TitleA')
      expect(wrapper.find('.keep-alive-action-a').exists()).toBe(true)
      expect(wrapper.find('.keep-alive-footer-a').exists()).toBe(true)

      await wrapper.setProps({ page: 'b' })
      await nextTick()

      expect(wrapper.get('.link-title').text()).toBe('TitleB')
      expect(wrapper.get('.dialog').attributes('title')).toBe('TitleB')
      expect(wrapper.find('.keep-alive-action-b').exists()).toBe(true)
      expect(wrapper.find('.keep-alive-footer-b').exists()).toBe(true)
      expect(wrapper.find('.keep-alive-action-a').exists()).toBe(false)
      expect(wrapper.find('.keep-alive-footer-a').exists()).toBe(false)

      await wrapper.setProps({ page: 'a' })
      await nextTick()

      expect(wrapper.get('.link-title').text()).toBe('TitleA')
      expect(wrapper.get('.dialog').attributes('title')).toBe('TitleA')
      expect(wrapper.find('.keep-alive-action-a').exists()).toBe(true)
      expect(wrapper.find('.keep-alive-footer-a').exists()).toBe(true)
      expect(wrapper.find('.keep-alive-action-b').exists()).toBe(false)
      expect(wrapper.find('.keep-alive-footer-b').exists()).toBe(false)

      wrapper.unmount()
    })

    it('should keep the newly active content projected when KeepAlive evicts the previous cache', async () => {
      const wrapper = mount(LayerLinkKeepAliveHost, {
        props: { page: 'a', max: 1 },
      })
      await nextTick()

      expect(wrapper.get('.link-title').text()).toBe('TitleA')
      expect(wrapper.get('.dialog').attributes('title')).toBe('TitleA')

      await wrapper.setProps({ page: 'b' })
      await nextTick()

      expect(wrapper.get('.link-title').text()).toBe('TitleB')
      expect(wrapper.get('.dialog').attributes('title')).toBe('TitleB')
      expect(wrapper.find('.keep-alive-action-b').exists()).toBe(true)
      expect(wrapper.find('.keep-alive-footer-b').exists()).toBe(true)
      expect(wrapper.find('.keep-alive-action-a').exists()).toBe(false)

      await wrapper.setProps({ page: 'a' })
      await nextTick()

      expect(wrapper.get('.link-title').text()).toBe('TitleA')
      expect(wrapper.get('.dialog').attributes('title')).toBe('TitleA')
      expect(wrapper.find('.keep-alive-action-a').exists()).toBe(true)
      expect(wrapper.find('.keep-alive-footer-a').exists()).toBe(true)
      expect(wrapper.find('.keep-alive-action-b').exists()).toBe(false)

      wrapper.unmount()
    })

    it('should clear projected define when an ancestor KeepAlive deactivates the active LinkContent and restore it on activation', async () => {
      const page = ref<'detail' | 'other'>('detail')
      const { LinkContent, LinkSlot, getLinkProp } = createLayerLink()
      const CachedLinkPage = defineComponent({
        name: 'CachedLinkPage',
        props: {
          LinkContent: { type: Object, required: true },
        },
        setup(componentProps) {
          return () =>
            h('div', { class: 'cached-link-page' }, [
              h(
                componentProps.LinkContent as never,
                { as: LayerLinkTemplateContent } as never,
              ),
            ])
        },
      })
      const OtherPage = defineComponent({
        name: 'OtherCachedPage',
        setup() {
          return () => h('div', { class: 'link-other-page' }, 'other')
        },
      })
      const wrapper = mountLink(() => {
        const current =
          page.value === 'detail'
            ? h(CachedLinkPage, { key: 'detail', LinkContent })
            : h(OtherPage, { key: 'other' })
        return h('div', [
          h(KeepAlive, null, { default: () => current }),
          h(LinkSlot, { name: 'footer' }),
          h('span', { class: 'link-title' }, String(getLinkProp('title', ''))),
        ])
      })
      await nextTick()

      expect(wrapper.get('.link-title').text()).toBe('FromTemplate')
      expect(wrapper.get('.template-footer').text()).toBe('Reset')

      page.value = 'other'
      await nextTick()

      expect(wrapper.get('.link-other-page').text()).toBe('other')
      expect(wrapper.get('.link-title').text()).toBe('')
      expect(wrapper.find('.template-footer').exists()).toBe(false)

      page.value = 'detail'
      await nextTick()

      expect(wrapper.get('.link-title').text()).toBe('FromTemplate')
      expect(wrapper.get('.template-footer').text()).toBe('Reset')

      wrapper.unmount()
    })
  })
})
