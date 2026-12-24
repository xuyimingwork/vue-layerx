import Vue, { defineComponent, h, nextTick, ref } from 'vue'
import { describe, expect, it } from 'vitest'
import { toValue } from '../polyfill'
import { normalizeComponentRoot, useAttrs } from '../vnode'

/**
 * Vue 2.7 only. The integration setup pre-seeds `ignoredElements`, which hides
 * the branch that creates the array when a host has never set it.
 */
describe('normalizeComponentRoot ignoredElements (Vue 2.7)', () => {
  it('should register layer-fragment when ignoredElements is unset', () => {
    const config = Vue.config as { ignoredElements?: (string | RegExp)[] }
    const prev = config.ignoredElements
    delete config.ignoredElements

    let root: unknown
    const Page = defineComponent({
      setup() {
        root = normalizeComponentRoot([h('span', 'a'), h('span', 'b')])
        return () => h('div')
      },
    })
    const vm = new Vue(Page as never)
    try {
      vm.$mount()
      expect(root).toBeTruthy()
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

