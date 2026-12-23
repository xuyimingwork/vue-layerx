import { describe, expect, it } from 'vitest'
import {
  VUE_LAYERX_CONTENT,
  isLayerContent,
  markLayerContent,
} from '../layer-content'

describe('layer-content mark (ADR 0016)', () => {
  it('should inject noop slot under VUE_LAYERX_CONTENT without touching props', () => {
    const marked = markLayerContent({ a: 1 }, { footer: () => null })
    expect(marked.props).toEqual({ a: 1 })
    expect(marked.props).not.toHaveProperty(VUE_LAYERX_CONTENT)
    expect(typeof marked.slots[VUE_LAYERX_CONTENT]).toBe('function')
    expect(marked.slots.footer).toBeTypeOf('function')
    expect(marked.slots[VUE_LAYERX_CONTENT]!()).toBeNull()
  })

  it('should detect content root from the slot mark alone', () => {
    const slot = { [VUE_LAYERX_CONTENT]: () => null }

    expect(isLayerContent(slot)).toBe(true)
    expect(isLayerContent({})).toBe(false)
  })
})
