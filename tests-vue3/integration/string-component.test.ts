import { defineComponent, getCurrentInstance, h, resolveComponent, type Component } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createLayer, type LayerInstance } from 'vue-layerx'
import { flushPromises } from '../helpers/dom'

const NamedShell = defineComponent({
  name: 'NamedShell',
  props: { modelValue: Boolean, title: String },
  emits: ['update:modelValue'],
  setup(props, { slots }) {
    return () =>
      props.modelValue
        ? h(
            'motion-dialog',
            { class: 'named-shell', 'data-title': props.title },
            slots.default?.(),
          )
        : null
  },
})

const NamedContent = defineComponent({
  name: 'NamedContent',
  props: { message: String },
  setup(props) {
    return () => h('span', { class: 'named-content' }, props.message)
  },
})

const LocalShell = defineComponent({
  name: 'LocalShell',
  props: { modelValue: Boolean },
  emits: ['update:modelValue'],
  setup(props, { slots }) {
    return () =>
      props.modelValue
        ? h('motion-dialog', { class: 'local-shell' }, slots.default?.())
        : null
  },
})

const LocalContent = defineComponent({
  name: 'LocalContent',
  props: { message: String },
  setup(props) {
    return () => h('span', { class: 'local-content' }, props.message)
  },
})

describe('string component names (Vue 3)', () => {
  it('should render globally registered container and content opened by string name', async () => {
    let dialog!: LayerInstance
    const Host = defineComponent({
      setup() {
        dialog = createLayer('named-shell' as never)('namedContent' as never)
        return () => h('motion-host')
      },
    })

    const wrapper = mount(Host, {
      global: {
        components: { NamedShell, NamedContent },
      },
    })
    dialog.open({
      props: { message: 'hi' },
      container: { props: { title: 'FromString' } },
    })
    await flushPromises()

    const shell = document.querySelector('.named-shell')
    expect(shell?.getAttribute('data-title')).toBe('FromString')
    expect(shell?.querySelector('.named-content')?.textContent).toBe('hi')
    wrapper.unmount()
  })

  it('should render a component registered only on the page that opens the layer', async () => {
    let dialog!: LayerInstance
    let pageComponents: Record<string, Component> | undefined

    const Page = defineComponent({
      components: { LocalShell, LocalContent },
      setup() {
        pageComponents = (
          getCurrentInstance()?.type as { components?: Record<string, Component> }
        ).components
        dialog = createLayer('local-shell' as never)('localContent' as never)
        return () =>
          h('div', { class: 'page' }, [
            h(LocalShell, { modelValue: true }, {
              default: () => h('span', { class: 'page-marker' }, 'on-page'),
            }),
          ])
      },
    })

    const wrapper = mount(Page, { attachTo: document.body })
    dialog.open({ props: { message: 'hi' } })
    await flushPromises()

    const shells = Array.from(document.querySelectorAll('.local-shell'))
    expect(pageComponents?.LocalShell).toBe(LocalShell)
    expect(pageComponents?.LocalContent).toBe(LocalContent)
    expect(shells).toHaveLength(2)
    expect(shells.some((el) => el.querySelector('.page-marker')?.textContent === 'on-page')).toBe(
      true,
    )
    expect(shells.some((el) => el.querySelector('.local-content')?.textContent === 'hi')).toBe(
      true,
    )
    expect(document.querySelector('localshell')).toBeNull()
    wrapper.unmount()
  })

  it('should not resolve host-local string names inside container, content, or nested components', async () => {
    const HostLocalMark = defineComponent({
      name: 'HostLocalMark',
      setup() {
        return () => h('span', { class: 'host-local-mark' }, 'local')
      },
    })
    const ShellChild = defineComponent({
      name: 'StringShellChild',
      setup() {
        return () => h(resolveComponent('HostLocalMark'), { 'data-probe': 'shell-child' })
      },
    })
    const ContentChild = defineComponent({
      name: 'StringContentChild',
      setup() {
        return () => h(resolveComponent('host-local-mark'), { 'data-probe': 'content-child' })
      },
    })
    const Shell = defineComponent({
      name: 'BoundaryShell',
      props: { modelValue: Boolean },
      emits: ['update:modelValue'],
      setup(props, { slots }) {
        return () =>
          props.modelValue
            ? h('motion-dialog', { class: 'boundary-shell' }, [
                h(resolveComponent('host-local-mark'), { 'data-probe': 'shell' }),
                h(ShellChild),
                slots.default?.(),
              ])
            : null
      },
    })
    const Content = defineComponent({
      name: 'BoundaryContent',
      setup() {
        return () =>
          h('div', { class: 'boundary-content' }, [
            h(resolveComponent('hostLocalMark'), { 'data-probe': 'content' }),
            h(ContentChild),
          ])
      },
    })

    let dialog!: LayerInstance
    const Page = defineComponent({
      components: { HostLocalMark },
      setup() {
        dialog = createLayer(Shell)(Content)
        return () =>
          h('div', { class: 'page' }, [
            h(resolveComponent('host-local-mark'), { 'data-probe': 'page' }),
          ])
      },
    })

    const wrapper = mount(Page, { attachTo: document.body })
    dialog.open()
    await flushPromises()

    const probe = (name: string) => document.querySelector(`[data-probe="${name}"]`)
    const page = probe('page')
    const shell = document.querySelector('.boundary-shell')
    expect(page?.tagName).toBe('SPAN')
    expect(page?.classList.contains('host-local-mark')).toBe(true)
    expect(page?.textContent).toBe('local')
    expect(shell).toBeTruthy()
    expect(shell?.querySelector('.host-local-mark')).toBeNull()
    expect(shell?.contains(page!)).toBe(false)
    expect(probe('shell')?.tagName.toLowerCase()).toBe('host-local-mark')
    expect(probe('shell-child')?.tagName.toLowerCase()).toBe('hostlocalmark')
    expect(probe('content')?.tagName.toLowerCase()).toBe('hostlocalmark')
    expect(probe('content-child')?.tagName.toLowerCase()).toBe('host-local-mark')
    for (const name of ['shell', 'shell-child', 'content', 'content-child']) {
      expect(shell?.contains(probe(name)!)).toBe(true)
    }
    wrapper.unmount()
  })

  it('should resolve host global string names inside container, content, and nested components', async () => {
    const HostGlobalMark = defineComponent({
      name: 'HostGlobalMark',
      props: { place: String },
      setup(props) {
        return () =>
          h(
            'span',
            { class: 'host-global-mark', 'data-probe': props.place },
            props.place,
          )
      },
    })
    const ShellChild = defineComponent({
      name: 'GlobalShellChild',
      setup() {
        return () => h(resolveComponent('HostGlobalMark'), { place: 'shell-child' })
      },
    })
    const ContentChild = defineComponent({
      name: 'GlobalContentChild',
      setup() {
        return () => h(resolveComponent('host-global-mark'), { place: 'content-child' })
      },
    })
    const Shell = defineComponent({
      name: 'GlobalBoundaryShell',
      props: { modelValue: Boolean },
      emits: ['update:modelValue'],
      setup(props, { slots }) {
        return () =>
          props.modelValue
            ? h('motion-dialog', { class: 'boundary-shell' }, [
                h(resolveComponent('host-global-mark'), { place: 'shell' }),
                h(ShellChild),
                slots.default?.(),
              ])
            : null
      },
    })
    const Content = defineComponent({
      name: 'GlobalBoundaryContent',
      setup() {
        return () =>
          h('div', { class: 'boundary-content' }, [
            h(resolveComponent('hostGlobalMark'), { place: 'content' }),
            h(ContentChild),
          ])
      },
    })

    let dialog!: LayerInstance
    const Page = defineComponent({
      setup() {
        dialog = createLayer(Shell)(Content)
        return () =>
          h('div', { class: 'page' }, [
            h(resolveComponent('host-global-mark'), { place: 'page' }),
          ])
      },
    })

    const wrapper = mount(Page, {
      attachTo: document.body,
      global: { components: { HostGlobalMark } },
    })
    dialog.open()
    await flushPromises()

    const shell = document.querySelector('.boundary-shell')
    expect(shell).toBeTruthy()
    for (const place of ['page', 'shell', 'shell-child', 'content', 'content-child']) {
      const el = document.querySelector(`[data-probe="${place}"]`)
      expect(el?.tagName).toBe('SPAN')
      expect(el?.classList.contains('host-global-mark')).toBe(true)
      expect(el?.textContent).toBe(place)
      expect(shell?.contains(el!)).toBe(place !== 'page')
    }
    wrapper.unmount()
  })
})
