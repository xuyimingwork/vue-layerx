import { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'
import { createHostRoot } from '../create-host-root'

const Root = defineComponent({
  name: 'HostRootStub',
  setup() {
    return () => h('div', { class: 'host-root' }, 'root')
  },
})

describe('createHostRoot (Vue 3)', () => {
  it('should ignore repeated mount and unmount on an unmounted handle', () => {
    const el = document.createElement('div')
    const handle = createHostRoot({ root: Root, host: null })

    // Unmount before mount is a no-op.
    expect(() => handle.unmount()).not.toThrow()

    handle.mount(el)
    handle.mount(el)
    expect(el.querySelector('.host-root')).toBeTruthy()

    handle.unmount()
    handle.unmount()
    expect(el.querySelector('.host-root')).toBeNull()
  })
})
