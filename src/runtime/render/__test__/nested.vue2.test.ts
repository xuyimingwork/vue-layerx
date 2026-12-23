import Vue, { defineComponent, getCurrentInstance, h, shallowRef } from 'vue'
import { describe, expect, it } from 'vitest'
import type { LayerBound } from '@/types'
import { useNestedLayerViewRender } from '../nested'

/**
 * Vue 2.7 only (`*.vue2.test.ts`). The sibling file runs under Vue 3 and cannot
 * see `Vue.options.components`.
 */
const NamedShell = defineComponent({
  name: 'NamedShell',
  setup() {
    return () => null
  },
})

const NamedContent = defineComponent({
  name: 'NamedContent',
  setup() {
    return () => null
  },
})

const LocalShell = defineComponent({
  name: 'LocalShell',
  setup() {
    return () => null
  },
})

type Vue2VNode = {
  tag?: string
  data?: { scopedSlots?: { default?: () => Vue2VNode } }
  componentOptions?: { Ctor?: { options?: { name?: string } } }
}

function componentName(vnode: Vue2VNode | undefined): string | undefined {
  return vnode?.componentOptions?.Ctor?.options?.name
}

function renderTree(bound: LayerBound) {
  let tree!: Vue2VNode
  let content: Vue2VNode | undefined
  const Renderer = defineComponent({
    setup() {
      const render = useNestedLayerViewRender(shallowRef(bound), shallowRef(true))
      return () => {
        tree = render(1) as Vue2VNode
        // Vue 2.7 h() requires an active component instance.
        content = tree.data?.scopedSlots?.default?.()
        return h('div')
      }
    },
  })
  const Page = defineComponent({
    setup() {
      return () => h(Renderer)
    },
  })
  const vm = new Vue(Page as never)
  vm.$mount()
  return {
    tree,
    content,
    vm,
    destroy() {
      vm.$destroy()
    },
  }
}

describe('useNestedLayerViewRender string component names (Vue 2.7)', () => {
  it('should resolve Pascal, camel, and kebab names from the global registry', () => {
    Vue.component('NamedShell', NamedShell)
    Vue.component('NamedContent', NamedContent)
    const pairs = [
      ['NamedShell', 'NamedContent'],
      ['namedShell', 'namedContent'],
      ['named-shell', 'named-content'],
    ] as const

    try {
      for (const [containerName, contentName] of pairs) {
        const { tree, content, destroy } = renderTree({
          container: {
            component: containerName as never,
            props: {},
            slots: {},
          },
          content: {
            component: contentName as never,
            props: { message: 'hi' },
            slots: {},
          },
        })
        expect(componentName(tree)).toBe('NamedShell')
        expect(componentName(content)).toBe('NamedContent')
        destroy()
      }
    } finally {
      delete Vue.options.components.NamedShell
      delete Vue.options.components.NamedContent
    }
  })

  it('should keep an unregistered string as an element tag', () => {
    const { tree, destroy } = renderTree({
      container: {
        component: 'MissingShell' as never,
        props: {},
        slots: {},
      },
    })
    expect(tree.componentOptions).toBeUndefined()
    expect(tree.tag).toBe('MissingShell')
    destroy()
  })

  it('should leave a string unresolved when that component is registered only on the parent', () => {
    let pageLocal: unknown
    let tree!: Vue2VNode

    const bound = shallowRef<LayerBound>({
      container: {
        component: 'LocalShell' as never,
        props: {},
        slots: {},
      },
    })

    const Renderer = defineComponent({
      name: 'LayerRenderer',
      setup() {
        const render = useNestedLayerViewRender(bound, shallowRef(true))
        return () => {
          tree = render() as Vue2VNode
          return h('div')
        }
      },
    })

    const Page = defineComponent({
      name: 'OpenerPage',
      components: { LocalShell },
      setup() {
        pageLocal = (
          getCurrentInstance() as { proxy?: { $options?: { components?: Record<string, unknown> } } }
        ).proxy?.$options?.components?.LocalShell
        return () => h(Renderer)
      },
    })

    const vm = new Vue(Page as never)
    vm.$mount()
    expect(pageLocal).toBeTruthy()
    expect(tree.componentOptions).toBeUndefined()
    expect(tree.tag).toBe('LocalShell')
    vm.$destroy()
  })
})
