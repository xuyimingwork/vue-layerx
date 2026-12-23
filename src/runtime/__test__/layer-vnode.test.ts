import { describe, expect, it } from 'vitest'
import { defineComponent, h, type VNode } from 'vue'
import { mount } from '@vue/test-utils'
import { VUE_LAYERX_CONTENT } from '@/shared/layer-content'
import { createLayerContentVNode, createLayerVNode } from '../layer-vnode'

const Stub = defineComponent({
  name: 'Stub',
  setup() {
    return () => null
  },
})

const props = { message: 'hello' }
const slots = { footer: () => null }

function renderInSetup(create: () => VNode): VNode {
  let vnode!: VNode
  const wrapper = mount(
    defineComponent({
      setup() {
        return () => {
          vnode = create()
          return null
        }
      },
    }),
  )
  wrapper.unmount()
  return vnode
}

describe('createLayerVNode', () => {
  it('should resolve the node component and keep props, slots, and key', () => {
    const vnode = renderInSetup(() =>
      createLayerVNode(Stub, { ...props, key: '1' }, slots),
    )
    expect(vnode.type).toBe(Stub)
    expect(vnode.props?.message).toBe('hello')
    expect(vnode.key ?? vnode.props?.key).toBe('1')
    expect(typeof (vnode.children as Record<string, unknown>)?.footer).toBe(
      'function',
    )
    expect(
      (vnode.children as Record<string, unknown>)?.[VUE_LAYERX_CONTENT],
    ).toBeUndefined()
  })

  it('should resolve a registered string component name', () => {
    const Named = defineComponent({
      name: 'NamedStub',
      setup() {
        return () => null
      },
    })
    let vnode!: VNode
    const wrapper = mount(
      defineComponent({
        setup() {
          return () => {
            vnode = createLayerVNode('named-stub', props, slots)
            return null
          }
        },
      }),
      { global: { components: { NamedStub: Named } } },
    )
    expect(vnode.type).toBe(Named)
    wrapper.unmount()
  })
})

describe('createLayerContentVNode', () => {
  it('should mark content slots without dropping user slots', () => {
    const vnode = renderInSetup(() =>
      createLayerContentVNode(Stub, { ...props, key: '2' }, slots),
    )
    const marked = vnode.children as Record<string, unknown>
    expect(vnode.type).toBe(Stub)
    expect(vnode.key ?? vnode.props?.key).toBe('2')
    expect(typeof marked.footer).toBe('function')
    expect(typeof marked[VUE_LAYERX_CONTENT]).toBe('function')
  })

  it('should clone a VNode :as and overlay props and the content-root mark', () => {
    const vnode = renderInSetup(() =>
      createLayerContentVNode(
        h(Stub, { message: 'from-vnode' }),
        { message: 'overlay', key: '3' },
        slots,
      ),
    )
    const marked = vnode.children as Record<string, unknown>
    expect(vnode.type).toBe(Stub)
    expect(vnode.props?.message).toBe('overlay')
    expect(vnode.key ?? vnode.props?.key).toBe('3')
    expect(typeof marked.footer).toBe('function')
    expect(typeof marked[VUE_LAYERX_CONTENT]).toBe('function')
  })
})
