import Vue, { defineComponent, h, nextTick, ref } from 'vue'
import { describe, expect, it } from 'vitest'
import { toValue } from '../polyfill'
import { normalizeComponentRoot, useAttrs } from '../vnode'

describe('normalizeComponentRoot ignoredElements (Vue 2.7)', () => {
  it('should wrap multiple vnodes and register layer-fragment once', () => {
    const config = Vue.config as { ignoredElements: (string | RegExp)[] }
    const prev = config.ignoredElements
    config.ignoredElements = []

    let root: unknown
    const Page = defineComponent({
      setup() {
        root = normalizeComponentRoot([h('span', 'a'), h('span', 'b')])
        normalizeComponentRoot([h('span', 'c'), h('span', 'd')])
        return () => h('div')
      },
    })
    const vm = new Vue(Page as never)
    try {
      vm.$mount()
      expect(root).toBeTruthy()
      const vnode = root as {
        tag?: string
        data?: { style?: unknown }
        children?: unknown
      }
      expect(vnode.tag).toBe('layer-fragment')
      expect(vnode.data?.style).toEqual({ display: 'contents' })
      expect(vnode.children).toHaveLength(2)
      expect(config.ignoredElements).toEqual(['layer-fragment'])
    } finally {
      config.ignoredElements = prev
      vm.$destroy()
    }
  })
})

describe('useAttrs (Vue 2.7)', () => {
  it('should return a getter that snapshots attrs and flat onXxx listeners', async () => {
    const title = ref('Hi')
    const clicks: string[] = []
    const kinds: string[] = []

    const Child = defineComponent({
      inheritAttrs: false,
      setup() {
        const attrs = useAttrs()
        return () => {
          kinds.push(typeof attrs)
          const current = toValue(attrs)
          return h(
            'span',
            {
              class: 'child',
              on: {
                click: () => (current.onClick as (() => void) | undefined)?.(),
              },
            },
            String(current.title ?? ''),
          )
        }
      },
    })

    const Parent = defineComponent({
      setup() {
        return () =>
          h(Child as never, {
            attrs: { title: title.value },
            on: { click: () => clicks.push('clicked') },
          })
      },
    })

    const vm = new Vue(Parent as never).$mount()
    const child = vm.$el as HTMLElement
    expect(kinds[0]).toBe('function')
    expect(child.textContent).toBe('Hi')
    child.click()
    expect(clicks).toEqual(['clicked'])

    title.value = 'Updated'
    await nextTick()
    expect((vm.$el as HTMLElement).textContent).toBe('Updated')
    vm.$destroy()
  })
})

