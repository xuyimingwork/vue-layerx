import { reactive, ref } from 'vue'
import { describe, expect, it } from 'vitest'
import { del, set, toValue } from '../polyfill'

describe('compat polyfill (Vue 3)', () => {
  it('should unwrap refs and getters when calling toValue', () => {
    expect(toValue(1)).toBe(1)
    expect(toValue(ref(2))).toBe(2)
    expect(toValue(() => 3)).toBe(3)
  })

  it('should assign and delete keys on a reactive object', () => {
    const target = reactive<Record<string, number>>({ keep: 1 })
    expect(set(target, 'added', 2)).toBe(2)
    expect(target.added).toBe(2)
    del(target, 'keep')
    expect('keep' in target).toBe(false)
  })
})
