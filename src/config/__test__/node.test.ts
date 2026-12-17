import { describe, expect, it, vi } from 'vitest'
import { defineComponent, isReactive, reactive, ref } from 'vue'
import {
  mergeProps,
  mergeNode,
  normalizeNode,
  normalizeNodeContent,
} from '../node'

describe('normalizeNode', () => {
  it('should return undefined for empty input', () => {
    expect(normalizeNode(undefined)).toBeUndefined()
  })

  it('should markRaw component so reactive getters keep identity', () => {
    const Comp = defineComponent({ name: 'N', setup: () => () => null })
    const normalized = normalizeNode({ component: Comp })
    const store = reactive({
      get frag() {
        return { content: { component: normalized!.component } }
      },
    })
    expect(store.frag.content.component).toBe(Comp)
    expect(isReactive(store.frag.content.component)).toBe(false)
  })

  it('should keep string component names as-is', () => {
    const normalized = normalizeNode({ component: 'OrderDetail' })
    expect(normalized?.component).toBe('OrderDetail')
  })

  it('should not mutate input props.ref', () => {
    const userRef = ref(null)
    const node = { props: { a: 1, ref: userRef } }
    const normalized = normalizeNode(node)

    expect(node.props.ref).toBe(userRef)
    expect(typeof normalized?.props?.ref).toBe('function')
    expect(normalized?.props?.a).toBe(1)
  })

  it('should normalize closeOn array on content nodes', () => {
    const closeOn = ['done']
    const normalized = normalizeNodeContent({ closeOn })
    expect(normalized?.closeOn).toEqual({
      done: { when: 'always', confirmed: false },
    })
    expect(normalized?.closeOn).not.toBe(closeOn as never)
  })
})

describe('mergeProps', () => {
  it('should shallow merge later sources over earlier ones', () => {
    expect(mergeProps({ a: 1, b: 1 }, { b: 2, c: 3 })).toEqual({ a: 1, b: 2, c: 3 })
  })

  it('should chain ref callbacks in source order', () => {
    const calls: string[] = []
    const a = vi.fn(() => calls.push('a'))
    const b = vi.fn(() => calls.push('b'))
    const c = vi.fn(() => calls.push('c'))

    const merged = mergeProps(
      { ref: a },
      { ref: b },
      { ref: c },
    )

    expect(typeof merged.ref).toBe('function')
    ;(merged.ref as (el: null) => void)(null)
    expect(calls).toEqual(['a', 'b', 'c'])
  })

  it('should chain ref Ref objects', () => {
    const userRef = ref(null)
    const internal = vi.fn()
    const merged = mergeProps({ ref: internal }, { ref: userRef })

    const el = { id: 'x' } as never
    ;(merged.ref as (el: never) => void)(el)
    expect(internal).toHaveBeenCalledWith(el)
    expect(userRef.value).toStrictEqual(el)
  })

  it('should warn and ignore string ref', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const fn = vi.fn()
    const merged = mergeProps({ ref: fn }, { ref: 'formRef' as never })

    ;(merged.ref as (el: null) => void)(null)
    expect(fn).toHaveBeenCalled()
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })
})

describe('mergeNode', () => {
  it('should merge component, props, and slots with later sources winning', () => {
    const slotA = () => null
    const slotB = () => null

    expect(
      mergeNode([
        { component: 'A' as never, props: { w: '1' }, slots: { footer: slotA } },
        { component: 'B' as never, props: { w: '2', t: 'x' }, slots: { title: slotB } },
      ]),
    ).toEqual({
      component: 'B',
      props: { w: '2', t: 'x' },
      slots: { footer: slotA, title: slotB },
    })
  })

  it('should omit empty props and slots from the result', () => {
    expect(mergeNode([{ component: 'A' as never }])).toEqual({
      component: 'A',
    })
    expect(mergeNode([{ props: {} }, { slots: {} }])).toEqual({})
  })
})
