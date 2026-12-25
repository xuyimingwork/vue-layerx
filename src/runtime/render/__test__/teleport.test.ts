import { describe, expect, it, vi } from 'vitest'
import {
  defineComponent,
  getCurrentInstance,
  h,
  nextTick,
  shallowRef,
  Teleport,
  type Ref,
  type VNode,
} from 'vue'
import { mount } from '@vue/test-utils'
import { MinimalContainer } from '@tests/fixtures/components'
import type { LayerBound } from '@/types'
import { LayerNoContainer } from '@/shared/layer-no-container'
import { useTeleportLayerViewRender } from '../teleport'

const StubContent = defineComponent({
  name: 'StubContent',
  setup() {
    return () => null
  },
})

const OtherContainer = defineComponent({
  name: 'OtherContainer',
  setup(_, { slots }) {
    return () => slots.default?.() ?? null
  },
})

type RenderFn = ReturnType<typeof useTeleportLayerViewRender>

function setupRender(
  bound: Ref<LayerBound>,
  visible: Ref<boolean> = shallowRef(true),
): { render: RenderFn; unmount: () => void } {
  let render!: RenderFn
  const wrapper = mount(
    defineComponent({
      setup() {
        render = useTeleportLayerViewRender(bound, visible)
        return () => null
      },
    }),
  )
  return {
    render,
    unmount: () => wrapper.unmount(),
  }
}

function asArrayTree(tree: ReturnType<RenderFn>): [VNode, VNode | null] {
  expect(Array.isArray(tree)).toBe(true)
  return tree as [VNode, VNode | null]
}

function setAnchor(containerVNode: VNode, el: HTMLUnknownElement | null) {
  const anchor = (
    containerVNode.children as { default?: () => VNode }
  ).default?.()
  const anchorRef = anchor?.props?.ref as ((el: unknown) => void) | undefined
  expect(anchorRef).toBeTypeOf('function')
  anchorRef!(el)
}

describe('useTeleportLayerViewRender (Teleport + parking)', () => {
  it('should omit teleport before the anchor is set', () => {
    const bound = shallowRef({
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
    } as LayerBound)
    const { render, unmount } = setupRender(bound)
    const [containerVNode, teleportVNode] = asArrayTree(render(1))

    expect(containerVNode.type).toBe(MinimalContainer)
    expect(teleportVNode).toBeNull()
    unmount()
  })

  it('should place a layer-content-to anchor and teleport marked content', () => {
    const bound = shallowRef({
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
    } as LayerBound)
    const { render, unmount } = setupRender(bound)
    const target = document.createElement('div')

    const [containerBefore] = asArrayTree(render(1))
    setAnchor(containerBefore, target)

    const [containerVNode, teleportVNode] = asArrayTree(render(1))
    const anchor = (
      containerVNode.children as { default?: () => VNode }
    ).default?.()
    expect(anchor?.type).toBe('layer-content-to')
    expect(anchor?.props?.style).toEqual({ display: 'contents' })

    expect(teleportVNode?.type).toBe(Teleport)
    expect(teleportVNode?.props?.to).toBe(target)
    expect(teleportVNode?.props?.defer).toBeUndefined()
    expect(teleportVNode?.props?.disabled).toBeUndefined()

    const contentVNode = (teleportVNode?.children as VNode[])?.[0]
    const contentProps = contentVNode?.props as
      | Record<PropertyKey, unknown>
      | undefined
    expect(contentProps?.message).toBe('hello')
    expect(contentProps?.key).toBe(1)
    const contentSlots = contentVNode?.children as
      | Record<string, unknown>
      | undefined
    expect(typeof contentSlots?.VUE_LAYERX_CONTENT).toBe('function')
    unmount()
  })

  it('should teleport to parking when container changes before the new anchor mounts', () => {
    const bound = shallowRef({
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
    } as LayerBound)
    const { render, unmount } = setupRender(bound)
    const target = document.createElement('div')

    setAnchor(asArrayTree(render(1))[0], target)

    bound.value = {
      ...bound.value,
      container: {
        component: OtherContainer,
        props: { modelValue: true },
        slots: {},
      },
    }
    setAnchor(asArrayTree(render(1))[0], null)

    const [, teleportVNode] = asArrayTree(render(1))
    expect(teleportVNode?.type).toBe(Teleport)
    expect((teleportVNode?.props?.to as HTMLElement)?.tagName).toBe(
      'LAYER-CONTENT-PARKING',
    )
    expect(teleportVNode?.props?.defer).toBeUndefined()
    expect((teleportVNode?.children as VNode[])?.[0]?.type).toBe(StubContent)
    unmount()
  })

  it('should clear placement when the container disappears before the anchor detaches', () => {
    const bound = shallowRef({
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
    } as LayerBound)
    const { render, unmount } = setupRender(bound)
    const [containerVNode] = asArrayTree(render(1))
    const target = document.createElement('div')
    setAnchor(containerVNode, target)

    bound.value = { content: bound.value.content } as LayerBound
    setAnchor(containerVNode, null)
    expect(render(1)).toBeNull()
    unmount()
  })

  it('should omit content branch when content is undefined', () => {
    const bound = shallowRef({
      container: {
        component: MinimalContainer,
        props: { modelValue: false },
        slots: {},
      },
    } as LayerBound)
    const { render, unmount } = setupRender(bound)
    const target = document.createElement('div')

    setAnchor(asArrayTree(render())[0], target)

    const [, teleportVNode] = asArrayTree(render())
    expect(teleportVNode?.type).toBe(Teleport)
    expect((teleportVNode?.children as VNode[])?.[0]).toBeNull()
    unmount()
  })

  it('should use Teleport tree for LayerNoContainer and project props onto content', () => {
    const contentRef = vi.fn()
    const onUpdate = vi.fn()
    const bound = shallowRef({
      container: {
        component: LayerNoContainer,
        props: {
          modelValue: true,
          'onUpdate:modelValue': onUpdate,
          width: '480px',
          title: 'from-container',
        },
        slots: {},
      },
      content: {
        component: StubContent,
        props: {
          message: 'hello',
          width: '720px',
          ref: contentRef,
        },
        slots: {},
      },
    } as LayerBound)
    const { render, unmount } = setupRender(bound)
    const target = document.createElement('div')

    setAnchor(asArrayTree(render(2))[0], target)

    const [containerVNode, teleportVNode] = asArrayTree(render(2))
    expect(containerVNode.type).toBe(LayerNoContainer)
    expect(containerVNode.props).toEqual({})

    const contentVNode = (teleportVNode?.children as VNode[])?.[0]
    const props = contentVNode?.props as Record<PropertyKey, unknown>
    expect(contentVNode?.type).toBe(StubContent)
    expect(props.message).toBe('hello')
    expect(props.modelValue).toBe(true)
    expect(props['onUpdate:modelValue']).toBe(onUpdate)
    expect(props.width).toBe('720px')
    expect(props.title).toBe('from-container')
    expect(props.ref).toBe(contentRef)
    expect(props.key).toBe(2)

    const contentSlots = contentVNode?.children as
      | Record<string, unknown>
      | undefined
    expect(typeof contentSlots?.VUE_LAYERX_CONTENT).toBe('function')
    unmount()
  })

  describe('string component names', () => {
    const NamedShell = defineComponent({
      name: 'NamedShell',
      setup(_, { slots }) {
        return () => slots.default?.() ?? null
      },
    })

    const NamedContent = defineComponent({
      name: 'NamedContent',
      setup() {
        return () => null
      },
    })

    const LocalShell = defineComponent({
      name: 'LocalShell',
      setup() {
        return () => null
      },
    })

    async function renderNamed(
      containerName: string,
      contentName: string,
    ): Promise<{ container: VNode; content: VNode; unmount: () => void }> {
      const bound = shallowRef({
        container: {
          component: containerName,
          props: {},
          slots: {},
        },
        content: {
          component: contentName,
          props: { message: 'hi' },
          slots: {},
        },
      } as LayerBound)
      let tree!: ReturnType<RenderFn>
      const wrapper = mount(
        defineComponent({
          setup() {
            const render = useTeleportLayerViewRender(bound, shallowRef(true))
            return () => {
              tree = render(1)
              return null
            }
          },
        }),
        {
          global: {
            components: { NamedShell, NamedContent },
          },
        },
      )
      const target = document.createElement('div')
      setAnchor(asArrayTree(tree)[0], target)
      await nextTick()
      const [container, teleport] = asArrayTree(tree)
      const content = (teleport?.children as VNode[])?.[0]
      expect(content).toBeTruthy()
      return {
        container,
        content: content!,
        unmount: () => wrapper.unmount(),
      }
    }

    it('should resolve Pascal, camel, and kebab names from the app registry', async () => {
      const pairs = [
        ['NamedShell', 'NamedContent'],
        ['namedShell', 'namedContent'],
        ['named-shell', 'named-content'],
      ] as const

      for (const [containerName, contentName] of pairs) {
        const { container, content, unmount } = await renderNamed(
          containerName,
          contentName,
        )
        expect(container.type).toBe(NamedShell)
        expect(content.type).toBe(NamedContent)
        unmount()
      }
    })

    it('should keep an unregistered string as an element tag', () => {
      const bound = shallowRef({
        container: {
          component: 'MissingShell',
          props: {},
          slots: {},
        },
      } as LayerBound)
      let containerType: unknown
      const wrapper = mount(
        defineComponent({
          setup() {
            const render = useTeleportLayerViewRender(bound, shallowRef(true))
            return () => {
              containerType = asArrayTree(render())[0].type
              return null
            }
          },
        }),
        { global: { components: { NamedShell } } },
      )
      expect(containerType).toBe('MissingShell')
      wrapper.unmount()
    })

    it('should leave a string unresolved when that component is registered only on the parent', () => {
      const bound = shallowRef({
        container: {
          component: 'LocalShell',
          props: {},
          slots: {},
        },
        content: {
          component: 'LocalShell',
          props: {},
          slots: {},
        },
      } as LayerBound)
      let pageComponents: Record<string, unknown> | undefined
      let containerType: unknown

      const Renderer = defineComponent({
        name: 'LayerRenderer',
        setup() {
          const render = useTeleportLayerViewRender(bound, shallowRef(true))
          return () => {
            containerType = asArrayTree(render())[0].type
            return null
          }
        },
      })

      const Page = defineComponent({
        name: 'OpenerPage',
        components: { LocalShell },
        setup() {
          pageComponents = (
            getCurrentInstance()?.type as { components?: Record<string, unknown> }
          ).components
          return () => h(Renderer)
        },
      })

      const wrapper = mount(Page)
      expect(pageComponents?.LocalShell).toBe(LocalShell)
      expect(containerType).toBe('LocalShell')
      wrapper.unmount()
    })
  })
})
