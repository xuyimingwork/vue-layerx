import { describe, expect, it } from 'vitest'
import { VUE_LAYERX_CONTENT, markLayerContent } from '@/shared/layer-content'
import { h } from 'vue'
import {
  h as platformH,
  toComponentRoot,
  toPlatformSlots,
  toPlatformVNodeData,
} from '../platform'

describe('toPlatformVNodeData', () => {
  it('should map onUpdate and onXxx flat keys into on', () => {
    const done = () => {}
    const update = () => {}
    expect(
      toPlatformVNodeData({
        title: 'Hi',
        onDone: done,
        'onUpdate:modelValue': update,
        onInput: done,
      }),
    ).toEqual({
      attrs: { title: 'Hi' },
      on: {
        done,
        'update:modelValue': update,
        input: done,
      },
    })
  })

  it('should map onHook:created to hook:created', () => {
    const created = () => {}
    expect(
      toPlatformVNodeData({
        'onHook:created': created,
      }),
    ).toEqual({
      on: { 'hook:created': created },
    })
  })

  it('should keep malformed on* keys in attrs when event parse fails', () => {
    expect(toPlatformVNodeData({ onfoo: 1 })).toEqual({
      attrs: { onfoo: 1 },
    })
  })

  it('should leave content props unchanged when marking the content root', () => {
    const marked = markLayerContent({
      key: 1,
      ref: 'el',
      class: 'x',
      style: { color: 'red' },
      width: 100,
    })
    const data = toPlatformVNodeData(marked.props)
    expect(data.key).toBe(1)
    expect(data.ref).toBe('el')
    expect(data.class).toBe('x')
    expect(data.style).toEqual({ color: 'red' })
    expect(data.attrs).toEqual({
      width: 100,
    })
    expect(data.attrs).not.toHaveProperty(VUE_LAYERX_CONTENT)
    expect(data.on).toBeUndefined()
    expect(typeof marked.slots[VUE_LAYERX_CONTENT]).toBe('function')
  })

  it('should pass symbol keys through on the data object', () => {
    const sym = Symbol('x')
    const data = toPlatformVNodeData({ [sym]: 1, a: 2 })
    expect(data[sym]).toBe(1)
    expect(data.attrs).toEqual({ a: 2 })
  })
})

describe('toPlatformSlots', () => {
  it('should omit scopedSlots when empty', () => {
    expect(toPlatformSlots({})).toEqual({})
    expect(toPlatformSlots({ footer: undefined })).toEqual({})
  })

  it('should wrap defined slot renders as scopedSlots with proxy for $slots', () => {
    const footer = () => null
    const result = toPlatformSlots({ footer, header: undefined })
    expect(result.scopedSlots?.footer).toBeTypeOf('function')
    expect(result.scopedSlots?.footer).not.toBe(footer)
    expect(
      (result.scopedSlots?.footer as { proxy?: boolean } | undefined)?.proxy,
    ).toBe(true)
    expect(result.scopedSlots?.header).toBeUndefined()
  })
})

/** Vue 2 `h` data as seen under Vue 3 (`props`) or Vue 2.7 (`data`). */
function vue2Data(vnode: {
  data?: Record<string, unknown>
  props?: Record<string, unknown> | null
}) {
  return (vnode.data ?? vnode.props) as {
    attrs?: Record<string, unknown>
    on?: Record<string, unknown>
    scopedSlots?: Record<string, (() => unknown) & { proxy?: boolean }>
    key?: unknown
  } | null
}

describe('h', () => {
  const Stub = 'div'

  it('should convert flat onUpdate props into Vue 2 on', () => {
    const update = () => {}
    const vnode = platformH(Stub, {
      title: 'Hi',
      'onUpdate:modelValue': update,
    })
    const data = vue2Data(vnode)
    expect(data?.attrs?.title).toBe('Hi')
    expect(data?.on?.['update:modelValue']).toBe(update)
  })

  it('should convert a slots map into scopedSlots with proxy', () => {
    const footer = () => null
    const vnode = platformH(Stub, { title: 'Hi' }, { footer })
    const slot = vue2Data(vnode)?.scopedSlots?.footer
    expect(slot).toBeTypeOf('function')
    expect(slot).not.toBe(footer)
    expect(slot?.proxy).toBe(true)
  })

  it('should treat a default slot function as scopedSlots.default', () => {
    const render = () => null
    const vnode = platformH(Stub, { key: 'slot' }, render)
    const data = vue2Data(vnode)
    expect(data?.key).toBe('slot')
    expect(data?.scopedSlots?.default).toBeTypeOf('function')
    expect(data?.scopedSlots?.default?.proxy).toBe(true)
  })

  it('should accept omitted props', () => {
    const vnode = platformH(Stub)
    expect(vnode).toBeTruthy()
  })
})

describe('toComponentRoot', () => {
  it('should return null for empty input', () => {
    expect(toComponentRoot(null)).toBeNull()
    expect(toComponentRoot(undefined)).toBeNull()
    expect(toComponentRoot([])).toBeNull()
  })

  it('should passthrough a single vnode', () => {
    const node = h('button', { class: 'one' }, 'ok')
    expect(toComponentRoot(node)).toBe(node)
    expect(toComponentRoot([node])).toBe(node)
  })

  it('should wrap multiple vnodes in a display:contents layer-fragment', () => {
    const a = h('button', { class: 'a' }, 'a')
    const b = h('button', { class: 'b' }, 'b')
    const root = toComponentRoot([a, b]) as {
      tag?: string
      type?: unknown
      data?: { style?: unknown }
      props?: { style?: unknown }
      children?: unknown
    } | null
    expect(root).toBeTruthy()
    // Root vitest resolves `vue` to 3 (type/props); vue2-coverage uses 2.7 (tag/data).
    expect(root!.tag ?? root!.type).toBe('layer-fragment')
    expect(root!.data?.style ?? root!.props?.style).toEqual({ display: 'contents' })
    expect(root!.children).toEqual([a, b])
  })
})
