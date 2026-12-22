import { afterEach, describe, expect, it, vi } from 'vitest'
import { fromOn, isOn, toOn, warn } from '@/shared/utils'

describe('isOn', () => {
  it('should accept flat listener keys with a non-lowercase third character', () => {
    expect(isOn('onClick')).toBe(true)
    expect(isOn('onInput')).toBe(true)
    expect(isOn('onUpdate:modelValue')).toBe(true)
    expect(isOn('onHook:created')).toBe(true)
    expect(isOn('onVnodeBeforeMount')).toBe(true)
  })

  it('should reject keys whose third character is lowercase or missing', () => {
    expect(isOn('onfoo')).toBe(false)
    expect(isOn('once')).toBe(false)
    expect(isOn('on')).toBe(false)
    expect(isOn('title')).toBe(false)
    expect(isOn('click')).toBe(false)
  })
})

describe('toOn', () => {
  it('should prefix and capitalize event names', () => {
    expect(toOn('click')).toBe('onClick')
    expect(toOn('input')).toBe('onInput')
    expect(toOn('update:modelValue')).toBe('onUpdate:modelValue')
    expect(toOn('hook:created')).toBe('onHook:created')
  })
})

describe('fromOn', () => {
  it('should strip on and restore the event name', () => {
    expect(fromOn('onClick')).toBe('click')
    expect(fromOn('onInput')).toBe('input')
    expect(fromOn('onUpdate:modelValue')).toBe('update:modelValue')
    expect(fromOn('onHook:created')).toBe('hook:created')
  })

  it('should round-trip with toOn', () => {
    for (const event of ['click', 'input', 'update:modelValue', 'hook:created']) {
      expect(fromOn(toOn(event))).toBe(event)
    }
  })
})

describe('warn', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('should write to console.warn in non-production', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    warn('hello')
    expect(spy).toHaveBeenCalledWith('[vue-layerx] hello')
  })

  it('should no-op when NODE_ENV is production', () => {
    vi.stubEnv('NODE_ENV', 'production')
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    warn('hello')
    expect(spy).not.toHaveBeenCalled()
  })
})
