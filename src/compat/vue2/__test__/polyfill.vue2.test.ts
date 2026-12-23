import { nextTick, reactive, ref, watch } from 'vue'
import { describe, expect, it } from 'vitest'
import { del, set, toValue } from '../polyfill'

describe('compat polyfill (Vue 2.7)', () => {
  it('should unwrap refs and getters when calling toValue', () => {
    expect(toValue(1)).toBe(1)
    expect(toValue(ref(2))).toBe(2)
    expect(toValue(() => 3)).toBe(3)
  })

  it('should observe keys added with set and drop them with del', async () => {
    const target = reactive<{ added?: number }>({ added: undefined })
    const seen: Array<number | undefined> = []
    watch(
      () => target.added,
      (value) => {
        seen.push(value)
      },
    )

    set(target, 'added', 2)
    await nextTick()
    expect(seen).toEqual([2])

    del(target, 'added')
    expect('added' in target).toBe(false)
  })
})
