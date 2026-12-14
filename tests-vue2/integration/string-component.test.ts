import Vue, { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'
import { createLayer } from 'vue-layerx'
import { flushPromises } from '../helpers/dom'

const NamedShell = defineComponent({
  name: 'NamedShell',
  props: { value: Boolean, title: String },
  setup(props, { slots }) {
    return () =>
      props.value
        ? h(
            'motion-dialog',
            { class: 'named-shell', attrs: { 'data-title': props.title } },
            [slots.default?.(undefined as never)],
          )
        : null
  },
})

const NamedContent = defineComponent({
  name: 'NamedContent',
  props: { message: String },
  setup(props) {
    return () => h('span', { class: 'named-content' }, props.message ?? '')
  },
})

const LocalShell = defineComponent({
  name: 'LocalShell',
  props: { value: Boolean },
  setup(props, { slots }) {
    return () =>
      props.value
        ? h('motion-dialog', { class: 'local-shell' }, [
            slots.default?.(undefined as never),
          ])
        : null
  },
})

const LocalContent = defineComponent({
  name: 'LocalContent',
  props: { message: String },
  setup(props) {
    return () => h('span', { class: 'local-content' }, props.message ?? '')
  },
})

function globalComponents(): Record<string, unknown> {
  return (Vue as unknown as { options: { components: Record<string, unknown> } }).options
    .components
}

function mountHost(
  definition: Record<string, unknown>,
) {
  const vm = new Vue(definition as never)
  vm.$mount()
  document.body.appendChild(vm.$el)
  return {
    vm,
    destroy() {
      vm.$destroy()
      vm.$el.remove()
    },
  }
}

describe('string component names (Vue 2.7)', () => {
  it('should render globally registered container and content opened by string name', async () => {
    Vue.component('NamedShell', NamedShell)
    Vue.component('NamedContent', NamedContent)
    let dialog!: ReturnType<ReturnType<typeof createLayer>>

    const host = mountHost({
      setup() {
        dialog = createLayer('named-shell' as never)('namedContent' as never)
        return () => h('div', { class: 'test-host' })
      },
    })

    try {
      dialog.open({
        props: { message: 'hi' },
        container: { props: { title: 'FromString' } },
      })
      await flushPromises()

      const shell = document.querySelector('.named-shell')
      expect(shell?.getAttribute('data-title')).toBe('FromString')
      expect(shell?.querySelector('.named-content')?.textContent).toBe('hi')
    } finally {
      host.destroy()
      delete globalComponents().NamedShell
      delete globalComponents().NamedContent
    }
  })

  it('should render a component registered only on the page that opens the layer', async () => {
    let dialog!: ReturnType<ReturnType<typeof createLayer>>
    const host = mountHost({
      components: { LocalShell, LocalContent },
      setup() {
        dialog = createLayer('local-shell' as never)('localContent' as never)
        return () =>
          h('div', { class: 'page' }, [
            h(LocalShell, { props: { value: true } }, [
              h('span', { class: 'page-marker' }, 'on-page'),
            ]),
          ])
      },
    })

    try {
      expect(host.vm.$options.components?.LocalShell).toBeTruthy()
      expect(host.vm.$options.components?.LocalContent).toBeTruthy()

      dialog.open({ props: { message: 'hi' } })
      await flushPromises()

      const shells = Array.from(document.querySelectorAll('.local-shell'))
      expect(shells).toHaveLength(2)
      expect(shells.some((el) => el.querySelector('.page-marker')?.textContent === 'on-page')).toBe(
        true,
      )
      expect(shells.some((el) => el.querySelector('.local-content')?.textContent === 'hi')).toBe(
        true,
      )
      expect(document.querySelector('localshell')).toBeNull()
    } finally {
      host.destroy()
    }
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
        return () => h('HostLocalMark', { attrs: { 'data-probe': 'shell-child' } })
      },
    })
    const ContentChild = defineComponent({
      name: 'StringContentChild',
      setup() {
        return () => h('host-local-mark', { attrs: { 'data-probe': 'content-child' } })
      },
    })
    const Shell = defineComponent({
      name: 'BoundaryShell',
      props: { value: Boolean },
      setup(props, { slots }) {
        return () =>
          props.value
            ? h('motion-dialog', { class: 'boundary-shell' }, [
                h('host-local-mark', { attrs: { 'data-probe': 'shell' } }),
                h(ShellChild),
                slots.default?.(undefined as never),
              ])
            : null
      },
    })
    const Content = defineComponent({
      name: 'BoundaryContent',
      setup() {
        return () =>
          h('div', { class: 'boundary-content' }, [
            h('hostLocalMark', { attrs: { 'data-probe': 'content' } }),
            h(ContentChild),
          ])
      },
    })

    let dialog!: ReturnType<ReturnType<typeof createLayer>>
    const host = mountHost({
      components: { HostLocalMark },
      setup() {
        dialog = createLayer(Shell)(Content)
        return () =>
          h('div', { class: 'page' }, [
            h('host-local-mark', { attrs: { 'data-probe': 'page' } }),
          ])
      },
    })

    try {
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
    } finally {
      host.destroy()
    }
  })

  it('should resolve host global string names inside container, content, and nested components', async () => {
    const HostGlobalMark = defineComponent({
      name: 'HostGlobalMark',
      props: { place: String },
      setup(props) {
        return () =>
          h(
            'span',
            {
              class: 'host-global-mark',
              attrs: { 'data-probe': props.place },
            },
            props.place ?? '',
          )
      },
    })
    const ShellChild = defineComponent({
      name: 'GlobalShellChild',
      setup() {
        return () =>
          h('HostGlobalMark', { props: { place: 'shell-child' } })
      },
    })
    const ContentChild = defineComponent({
      name: 'GlobalContentChild',
      setup() {
        return () =>
          h('host-global-mark', { props: { place: 'content-child' } })
      },
    })
    const Shell = defineComponent({
      name: 'GlobalBoundaryShell',
      props: { value: Boolean },
      setup(props, { slots }) {
        return () =>
          props.value
            ? h('motion-dialog', { class: 'boundary-shell' }, [
                h('host-global-mark', { props: { place: 'shell' } }),
                h(ShellChild),
                slots.default?.(undefined as never),
              ])
            : null
      },
    })
    const Content = defineComponent({
      name: 'GlobalBoundaryContent',
      setup() {
        return () =>
          h('div', { class: 'boundary-content' }, [
            h('hostGlobalMark', { props: { place: 'content' } }),
            h(ContentChild),
          ])
      },
    })

    Vue.component('HostGlobalMark', HostGlobalMark)
    let dialog!: ReturnType<ReturnType<typeof createLayer>>
    const host = mountHost({
      setup() {
        dialog = createLayer(Shell)(Content)
        return () =>
          h('div', { class: 'page' }, [
            h('host-global-mark', { props: { place: 'page' } }),
          ])
      },
    })

    try {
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
    } finally {
      host.destroy()
      delete globalComponents().HostGlobalMark
    }
  })
})
