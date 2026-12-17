import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import {
  VUE_LAYERX_CONTENT,
  isLayerContent,
  markLayerContent,
} from '../layer-content'

describe('layer-content mark (ADR 0016)', () => {
  it('should inject prop and noop slot under VUE_LAYERX_CONTENT', () => {
    const marked = markLayerContent({ a: 1 }, { footer: () => null })
    expect(marked.props).toEqual({
      a: 1,
      [VUE_LAYERX_CONTENT]: true,
    })
    expect(typeof marked.slots[VUE_LAYERX_CONTENT]).toBe('function')
    expect(marked.slots.footer).toBeTypeOf('function')
    expect(marked.slots[VUE_LAYERX_CONTENT]!()).toBeNull()
  })

  it('should require both attr mark and slot mark via useAttrs/useSlots', () => {
    let both = false
    let attrsOnly = false
    let slotsOnly = false

    const Both = defineComponent({
      setup() {
        both = isLayerContent()
        return () => h('div')
      },
    })
    const AttrsOnly = defineComponent({
      setup() {
        attrsOnly = isLayerContent()
        return () => h('div')
      },
    })
    const SlotsOnly = defineComponent({
      setup() {
        slotsOnly = isLayerContent()
        return () => h('div')
      },
    })

    mount(Both, {
      attrs: { [VUE_LAYERX_CONTENT]: true },
      slots: { [VUE_LAYERX_CONTENT]: () => null },
    })
    mount(AttrsOnly, { attrs: { [VUE_LAYERX_CONTENT]: true } })
    mount(SlotsOnly, { slots: { [VUE_LAYERX_CONTENT]: () => null } })

    expect(both).toBe(true)
    expect(attrsOnly).toBe(false)
    expect(slotsOnly).toBe(false)
  })
})
