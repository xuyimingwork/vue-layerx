import Vue, { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'
import { toComponentRoot } from '../platform'

/**
 * Vue 2.7 only. The integration setup pre-seeds `ignoredElements`, which hides
 * the branch that creates the array when a host has never set it.
 */
describe('toComponentRoot ignoredElements (Vue 2.7)', () => {
  it('should register layer-fragment when ignoredElements is unset', () => {
    const config = Vue.config as { ignoredElements?: (string | RegExp)[] }
    const prev = config.ignoredElements
    delete config.ignoredElements

    let root: unknown
    const Page = defineComponent({
      setup() {
        root = toComponentRoot([h('span', 'a'), h('span', 'b')])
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
