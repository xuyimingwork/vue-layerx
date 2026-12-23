import { describe, expect, it } from 'vitest'
import {
  VUE_LAYERX_CONTENT,
  isLayerContent,
  markLayerContent,
} from '../layer-content'

describe('layer-content mark (ADR 0016)', () => {
  it('should inject noop slot under VUE_LAYERX_CONTENT', () => {
    const marked = markLayerContent({ footer: () => null })
    expect(typeof marked[VUE_LAYERX_CONTENT]).toBe('function')
    expect(marked.footer).toBeTypeOf('function')
    expect(marked[VUE_LAYERX_CONTENT]!()).toBeNull()
  })

  it('should detect content root from the slot mark alone', () => {
    const slot = { [VUE_LAYERX_CONTENT]: () => null }

    expect(isLayerContent(slot)).toBe(true)
    expect(isLayerContent({})).toBe(false)
  })
})
