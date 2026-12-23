import { defineComponent, getCurrentInstance, h, type Component } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { LayerHost } from '@/types/instance'
import { getHostComponents } from '../host-components'

const Local = defineComponent({
  name: 'Local',
  setup() {
    return () => h('span')
  },
})

const Other = defineComponent({
  name: 'Other',
  setup() {
    return () => h('i')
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

  it('adds the host component under its name without mutating the original map', () => {
    let host: LayerHost | null = null
    const Page = defineComponent({
      name: 'PageSelf',
      components: { Local },
      setup() {
        host = getCurrentInstance()
        return () => h('div')
      },
    })

    const wrapper = mount(Page)
    const original = (host as { components?: Record<string, Component> } | null)?.components
    const type = (host as { type?: Component } | null)?.type
    const components = getHostComponents(host)

    expect(components).not.toBe(original)
    expect(original?.PageSelf).toBeUndefined()
    expect(components?.Local).toBe(Local)
    expect(components?.PageSelf).toBe(type)
    wrapper.unmount()
  })

  it('overwrites the host name without mutating a map that already points at it', () => {
    const Self = defineComponent({
      name: 'PageSelf',
      setup() {
        return () => h('div')
      },
    })
    const registry = { PageSelf: Self, Local }
    const host = { components: registry, type: Self } as LayerHost
    const components = getHostComponents(host)

    expect(components).not.toBe(registry)
    expect(registry.PageSelf).toBe(Self)
    expect(components?.PageSelf).toBe(Self)
    expect(components?.Local).toBe(Local)
  })

  it('prefers the host component over a different local registration of the same name', () => {
    let host: LayerHost | null = null
    const Page = defineComponent({
      name: 'PageSelf',
      components: { PageSelf: Other, Local },
      setup() {
        host = getCurrentInstance()
        return () => h('div')
      },
    })

    const wrapper = mount(Page)
    const original = (host as { components?: Record<string, Component> } | null)?.components
    const components = getHostComponents(host)

    expect(original?.PageSelf).toBe(Other)
    expect(components?.PageSelf).toBe((host as { type?: Component } | null)?.type)
    expect(components?.Local).toBe(Local)
    wrapper.unmount()
  })

  it('registers a named host when its components field is null', () => {
    const Named = defineComponent({
      name: 'NamedOnly',
      setup() {
        return () => null
      },
    })

    expect(
      getHostComponents({ components: null, type: Named } as LayerHost)?.NamedOnly,
    ).toBe(Named)
  })
})
