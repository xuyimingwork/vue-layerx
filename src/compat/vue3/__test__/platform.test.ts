import { describe, expect, it } from 'vitest'
import { LAYER_CONTENT } from '@/shared/layer-content'
import { isLayerContent } from '../platform'

describe('isLayerContent', () => {
  it('should return false outside setup', () => {
    expect(isLayerContent(null)).toBe(false)
    expect(isLayerContent(undefined)).toBe(false)
  })

  it('should read the mark from vnode.props', () => {
    expect(
      isLayerContent({ vnode: { props: { [LAYER_CONTENT]: true } } }),
    ).toBe(true)
    expect(isLayerContent({ vnode: { props: {} } })).toBe(false)
    expect(isLayerContent({})).toBe(false)
  })
})
