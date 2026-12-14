import { defineComponent, getCurrentInstance, h, type Component } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { LayerHost } from '@/compat/types'
import { getHostComponents } from '../platform'

const Local = defineComponent({
  name: 'Local',
  setup() {
    return () => h('span')
  },
})

describe('getHostComponents', () => {
  it('returns undefined without a host', () => {
    expect(getHostComponents(null)).toBeUndefined()
  })

  it('returns the internal instance components map by reference', () => {
    let host: LayerHost | null = null
    const Page = defineComponent({
      components: { Local },
      setup() {
        host = getCurrentInstance()
        return () => h('div')
      },
    })

    const wrapper = mount(Page)
    const components = getHostComponents(host)
    expect(components).toBe(
      (host as { type?: { components?: Record<string, Component> } } | null)?.type?.components,
    )
    expect(components?.Local).toBe(Local)
    wrapper.unmount()
  })

  it('treats a null components field as absent', () => {
    expect(getHostComponents({ components: null } as LayerHost)).toBeUndefined()
  })
})
