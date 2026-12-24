import { KeepAlive, defineComponent, h, nextTick, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createKeepAliveStore } from '@/runtime/keep-alive-store'

function createRegistry() {
  let calls = 0
  const { store, useScopeStore } = createKeepAliveStore<string>(
    () => `value-${++calls}`,
  )
  return {
    store,
    useScopeStore,
    get calls() {
      return calls
    },
  }
}

function makeChild(useScopeStore: () => string, name: string) {
  let captured: string | null = null
  const Child = defineComponent({
    name,
    setup() {
      captured = useScopeStore()
      return () => h('div', name)
    },
  })
  return {
    Child,
    get: () => captured,
  }
}

describe('createKeepAliveStore', () => {
  it('should expose null store before any scope is activated', () => {
    const { store } = createRegistry()

    expect(store.value).toBeNull()
  })

  it('should create one store per setup scope and activate it on mount', () => {
    const registry = createRegistry()
    const { store, useScopeStore } = registry
    const first = makeChild(useScopeStore, 'First')
    const second = makeChild(useScopeStore, 'Second')

    const a = mount(first.Child)
    expect(first.get()).toBe('value-1')
    expect(store.value).toBe('value-1')

    const b = mount(second.Child)
    expect(second.get()).toBe('value-2')
    expect(store.value).toBe('value-2')

    // Unmounting an inactive scope must not clear the active store.
    a.unmount()
    expect(store.value).toBe('value-2')

    b.unmount()
    expect(store.value).toBeNull()
    expect(registry.calls).toBe(2)

    // Entry was dropped on unmount, so a fresh mount creates a new store.
    const c = mount(first.Child)
    expect(first.get()).toBe('value-3')
    expect(store.value).toBe('value-3')

    c.unmount()
  })

  it('should follow KeepAlive activation and reuse the cached scope store', async () => {
    const registry = createRegistry()
    const { store, useScopeStore } = registry
    const first = makeChild(useScopeStore, 'First')
    const second = makeChild(useScopeStore, 'Second')
    const active = ref<'first' | 'second'>('first')

    const Host = defineComponent({
      setup() {
        return () =>
          h(KeepAlive, null, {
            default: () =>
              active.value === 'first'
                ? h(first.Child, { key: 'first' })
                : h(second.Child, { key: 'second' }),
          })
      },
    })

    const wrapper = mount(Host)
    expect(store.value).toBe('value-1')
    expect(first.get()).toBe('value-1')

    active.value = 'second'
    await nextTick()
    expect(store.value).toBe('value-2')
    expect(second.get()).toBe('value-2')

    active.value = 'first'
    await nextTick()
    expect(store.value).toBe('value-1')
    expect(first.get()).toBe('value-1')
    expect(registry.calls).toBe(2)

    wrapper.unmount()
    expect(store.value).toBeNull()
  })
})
