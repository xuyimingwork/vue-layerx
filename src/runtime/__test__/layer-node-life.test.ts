import { describe, expect, it, vi } from 'vitest'
import { ON_LIFE_CLAIM } from '@/compat'
import { useLayerNodeLife } from '../layer-node-life'

describe('useLayerNodeLife', () => {
  it('should mark older bind expired after a later bind claims via toProps', () => {
    const life = useLayerNodeLife()
    const first = life.bind()
    const second = life.bind()

    expect(first.expired).toBe(false)
    expect(second.expired).toBe(false)

    const claim = second.toProps({})[ON_LIFE_CLAIM] as (() => void) | undefined
    claim?.()

    expect(first.expired).toBe(true)
    expect(second.expired).toBe(false)
  })

  it('should ignore stale ref(null) after claim while forwarding live refs', () => {
    const life = useLayerNodeLife()
    const first = life.bind()
    const second = life.bind()
    const firstRef = vi.fn()
    const secondRef = vi.fn()

    const firstProps = first.toProps({ ref: firstRef })
    const secondProps = second.toProps({ ref: secondRef })
    ;(secondProps[ON_LIFE_CLAIM] as () => void)()

    ;(firstProps.ref as (el: unknown) => void)(null)
    expect(firstRef).not.toHaveBeenCalled()

    const el = { marker: 'live' }
    ;(secondProps.ref as (el: unknown) => void)(el)
    expect(secondRef).toHaveBeenCalledWith(el)
  })

  it('should keep independent activeIds across useLayerNodeLife instances', () => {
    const containerLife = useLayerNodeLife()
    const contentLife = useLayerNodeLife()

    const container = containerLife.bind()
    const contentA = contentLife.bind()
    const contentB = contentLife.bind()

    ;(contentB.toProps({})[ON_LIFE_CLAIM] as () => void)()

    expect(contentA.expired).toBe(true)
    expect(contentB.expired).toBe(false)
    expect(container.expired).toBe(false)
  })

  it('should claim before invoking user ON_LIFE_CLAIM so the bag is active inside the hook', () => {
    const life = useLayerNodeLife()
    const bag = life.bind()
    const userClaim = vi.fn(() => {
      expect(bag.expired).toBe(false)
    })

    const props = bag.toProps({ [ON_LIFE_CLAIM]: userClaim })
    ;(props[ON_LIFE_CLAIM] as (...args: unknown[]) => void)('a', 1)

    expect(userClaim).toHaveBeenCalledOnce()
    expect(userClaim).toHaveBeenCalledWith('a', 1)
  })

  it('should expire a previous bind before the user ON_LIFE_CLAIM runs', () => {
    const life = useLayerNodeLife()
    const first = life.bind()
    const second = life.bind()
    const userClaim = vi.fn(() => {
      expect(first.expired).toBe(true)
      expect(second.expired).toBe(false)
    })

    ;(second.toProps({ [ON_LIFE_CLAIM]: userClaim })[ON_LIFE_CLAIM] as () => void)()

    expect(userClaim).toHaveBeenCalledOnce()
  })
})
