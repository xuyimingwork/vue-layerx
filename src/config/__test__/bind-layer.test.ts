import { defineComponent } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import type { LayerProps } from '@/types/config'
import { bindLayer } from '../bind'

const Container = defineComponent({ name: 'Container', setup: () => () => null })
const Content = defineComponent({ name: 'Content', setup: () => () => null })
const identity = (props: LayerProps) => props

describe('bindLayerTree', () => {
  it('should omit content when no content component is merged', () => {
    const bound = bindLayer({
      fragment: {
        content: {},
        container: { component: Container, props: { title: 'Shell' } },
      },
      visible: true,
      close: vi.fn(),
      toContainerProps: identity,
      toContentProps: identity,
    })

    expect(bound.content).toBeUndefined()
    expect(bound.container.component).toBe(Container)
    expect(bound.container.props).toEqual({
      title: 'Shell',
      modelValue: true,
      'onUpdate:modelValue': expect.any(Function),
    })
  })

  it('should resolve content from merged use tier', () => {
    const bound = bindLayer({
      fragment: {
        content: { component: Content },
        container: { component: Container },
      },
      visible: false,
      close: vi.fn(),
      toContainerProps: identity,
      toContentProps: identity,
    })

    expect(bound.content?.component).toBe(Content)
    expect(bound.container.props.modelValue).toBe(false)
  })

  it('should bind closeOn into content props', () => {
    const close = vi.fn()
    const bound = bindLayer({
      fragment: {
        content: {
          component: Content,
          closeOn: { done: { when: 'always', confirmed: false } },
        },
        container: { component: Container },
      },
      visible: true,
      close,
      toContainerProps: identity,
      toContentProps: identity,
    })

    ;(bound.content?.props.onDone as (() => void) | undefined)?.()
    expect(close).toHaveBeenCalled()
  })

  it('should let close gate skip closeOn while still running user listeners', () => {
    const close = vi.fn()
    const onDone = vi.fn()
    let allowClose = true
    const bound = bindLayer({
      fragment: {
        content: {
          component: Content,
          props: { onDone },
          closeOn: { done: { when: 'always', confirmed: false } },
        },
        container: { component: Container },
      },
      visible: true,
      close: (payload) => {
        if (!allowClose) return
        close(payload)
      },
      toContainerProps: identity,
      toContentProps: identity,
    })

    allowClose = false
    ;(bound.content?.props.onDone as (() => void) | undefined)?.()
    expect(onDone).toHaveBeenCalled()
    expect(close).not.toHaveBeenCalled()

    allowClose = true
    ;(bound.content?.props.onDone as (() => void) | undefined)?.()
    expect(close).toHaveBeenCalledOnce()
  })

  it('should post-process content props via toContentProps', () => {
    const bound = bindLayer({
      fragment: {
        content: {
          component: Content,
          closeOn: { done: { when: 'always', confirmed: false } },
        },
        container: { component: Container },
      },
      visible: true,
      close: vi.fn(),
      toContainerProps: identity,
      toContentProps: (props) => ({ ...props, marked: true }),
    })

    expect(bound.content?.props.marked).toBe(true)
    expect(bound.content?.props.onDone).toBeTypeOf('function')
  })

  it('should post-process container props via toContainerProps', () => {
    const bound = bindLayer({
      fragment: {
        container: { component: Container, props: { title: 'Shell' } },
      },
      visible: true,
      close: vi.fn(),
      toContainerProps: (props) => ({ ...props, marked: true }),
      toContentProps: identity,
    })

    expect(bound.container.props.marked).toBe(true)
    expect(bound.container.props.title).toBe('Shell')
    expect(bound.container.props.modelValue).toBe(true)
    expect(bound.container.props['onUpdate:modelValue']).toBeTypeOf('function')
  })

  it('should bind custom model prop on container', () => {
    const close = vi.fn()
    const bound = bindLayer({
      fragment: {
        content: {},
        container: { component: Container, model: 'open' },
      },
      visible: true,
      close,
      toContainerProps: identity,
      toContentProps: identity,
    })

    expect(bound.container.props.open).toBe(true)
    expect(bound.container.props['onUpdate:open']).toBeTypeOf('function')
    ;(bound.container.props['onUpdate:open'] as ((v: unknown) => void) | undefined)?.(false)
    expect(close).toHaveBeenCalled()
  })

  it('should bind closeOn and model together', () => {
    const close = vi.fn()
    const bound = bindLayer({
      fragment: {
        content: {
          component: Content,
          closeOn: { save: { when: 'always', confirmed: false } },
        },
        container: { component: Container, model: 'visible' },
      },
      visible: true,
      close,
      toContainerProps: identity,
      toContentProps: identity,
    })

    expect(bound.container.props.visible).toBe(true)
    ;(bound.content?.props.onSave as (() => void) | undefined)?.()
    expect(close).toHaveBeenCalled()
  })

  it('should skip bind output when container.component is missing', () => {
    const bound = bindLayer({
      fragment: {},
      visible: true,
      close: vi.fn(),
      toContainerProps: identity,
      toContentProps: identity,
    })

    expect(bound).toEqual({})
  })

  it('should fall back to the default model when container.model is empty', () => {
    const bound = bindLayer({
      fragment: {
        container: { component: Container, model: '' },
      },
      visible: true,
      close: vi.fn(),
      toContainerProps: identity,
      toContentProps: identity,
    })

    expect(bound.container.props.modelValue).toBe(true)
    expect(bound.container.props['onUpdate:modelValue']).toBeTypeOf('function')
  })

  it('should default missing props on container and content', () => {
    const bound = bindLayer({
      fragment: {
        container: { component: Container },
        content: { component: Content },
      },
      visible: false,
      close: vi.fn(),
      toContainerProps: identity,
      toContentProps: identity,
    })

    expect(bound.container.props.modelValue).toBe(false)
    expect(bound.content?.props).toEqual({})
  })
})
