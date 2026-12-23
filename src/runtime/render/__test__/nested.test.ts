import { describe, expect, it, vi } from 'vitest'
import { defineComponent, shallowRef, type Ref, type VNode } from 'vue'
import { MinimalContainer } from '@tests/fixtures/components'
import type { LayerBound } from '@/types'
import { LayerNoContainer } from '@/shared/layer-no-container'
import { useNestedLayerViewRender } from '../nested'

const StubContent = defineComponent({
  name: 'StubContent',
  setup() {
    return () => null
  },
})

function defaultSlot(vnode: VNode): VNode | null {
  return (vnode.children as { default?: () => VNode | null }).default?.() ?? null
}

function vnodeProps(vnode: VNode): Record<PropertyKey, unknown> {
  return (vnode.props ?? {}) as Record<PropertyKey, unknown>
}

describe('useNestedLayerViewRender (nested tree)', () => {
  function renderBound(bound: Ref<LayerBound>, contentId?: number) {
    // Nested tree has no setup-only parking; safe to call outside setup.
    return useNestedLayerViewRender(bound, shallowRef(true))(contentId)
  }

  it('should nest content in the container default slot', () => {
    const tree = renderBound(
      shallowRef({
        container: {
          component: MinimalContainer,
          props: { modelValue: true },
          slots: {},
        },
        content: {
          component: StubContent,
          props: { message: 'hello' },
          slots: {},
        },
      } as LayerBound),
      1,
    ) as VNode

    expect(tree.type).toBe(MinimalContainer)
    const content = defaultSlot(tree)
    expect(content?.type).toBe(StubContent)
    expect(vnodeProps(content!).message).toBe('hello')
    expect(content?.key ?? vnodeProps(content!).key).toBe(1)
  })

  it('should flatten LayerNoContainer and project container props onto content', () => {
    const onUpdate = vi.fn()
    const tree = renderBound(
      shallowRef({
        container: {
          component: LayerNoContainer,
          props: {
            modelValue: true,
            'onUpdate:modelValue': onUpdate,
            title: 'from-container',
            width: '480px',
          },
          slots: {},
        },
        content: {
          component: StubContent,
          props: {
            message: 'hello',
            width: '720px',
          },
          slots: {},
        },
      } as LayerBound),
      2,
    ) as VNode

    expect(tree.type).toBe(StubContent)
    const props = vnodeProps(tree)
    expect(props.message).toBe('hello')
    expect(props.modelValue).toBe(true)
    expect(props.title).toBe('from-container')
    expect(props.width).toBe('720px')
    expect(props['onUpdate:modelValue']).toBe(onUpdate)
    expect(tree.key ?? props.key).toBe(2)
  })

  it('should return null when the bound has no container component', () => {
    expect(renderBound(shallowRef({}))).toBeNull()
    expect(
      renderBound(
        shallowRef({
          container: { props: {}, slots: {} },
        } as LayerBound),
      ),
    ).toBeNull()
  })
})
