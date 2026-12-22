import { describe, expect, it } from 'vitest'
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

  it('should require both prop mark and slot mark', () => {
    const mark = { [VUE_LAYERX_CONTENT]: true }
    const slot = { [VUE_LAYERX_CONTENT]: () => null }

    expect(isLayerContent(mark, slot)).toBe(true)
    expect(isLayerContent(mark, {})).toBe(false)
    expect(isLayerContent({}, slot)).toBe(false)
    expect(isLayerContent({}, {})).toBe(false)
  })
})
