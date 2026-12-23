import Vue, { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'
import type { LayerHost } from '@/types/instance'
import { getHostComponents } from '../host-components'

/**
 * Vue 2.7 only (`*.vue2.test.ts`). `$options.components` must be returned by
 * reference so global components on its prototype still resolve.
 */
const Local = defineComponent({
  name: 'Local',
  setup() {
    return () => h('span')
  },
})

describe('getHostComponents (Vue 2.7)', () => {
  it('returns undefined without a host', () => {
    expect(getHostComponents(null)).toBeUndefined()
  })

  it('returns $options.components by reference', () => {
    const Page = defineComponent({
      components: { Local },
      setup() {
        return () => h('div')
      },
    })

    const vm = new Vue(Page as never)
    vm.$mount()
    const components = getHostComponents(vm as LayerHost)
    expect(components).toBe(vm.$options.components)
    expect(components?.Local).toBe(Local)
    vm.$destroy()
  })

  it('already includes the host constructor under its name', () => {
    const Page = defineComponent({
      name: 'PageSelf',
      components: { Local },
      setup() {
        return () => h('div')
      },
    })
    const Root = defineComponent({
      setup() {
        return () => h(Page)
      },
    })

    const vm = new Vue(Root as never)
    vm.$mount()
    const page = vm.$children[0]
    const components = getHostComponents(page as unknown as LayerHost)

    expect(components).toBe(page.$options.components)
    expect(components?.Local).toBe(Local)
    expect(components?.PageSelf).toBe((page as { constructor?: unknown }).constructor)
    vm.$destroy()
  })
})
