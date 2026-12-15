import { defineComponent, h, onBeforeUnmount } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { createLayer } from 'vue-layerx'
import { flushPromises, mountSetup } from '../helpers/dom'
import { MarkerContentA } from '../fixtures/components'

/**
 * Swap container.component while visible. Vue 2 mounts B before unmounting A.
 * A's beforeUnmount still owns its vnode listeners; emitting `input` there is
 * correct instance semantics (user onInput should run). The layer close is
 * gated by container node life (claimed on the new container's created hook).
 */
function makeEmitOnUnmountContainer(marker: 'A' | 'B') {
  return defineComponent({
    name: `EmitOnUnmountContainer${marker}`,
    model: { prop: 'value', event: 'input' },
    props: { value: Boolean },
    emits: ['input'],
    setup(_props, { emit }) {
      onBeforeUnmount(() => {
        emit('input', false)
      })
      return () =>
        h(
          'motion-dialog',
          { class: `shell shell-${marker.toLowerCase()}` },
          marker,
        )
    },
  })
}

describe('container emit race (Vue 2.7)', () => {
  it('should keep the layer open when the old container emits v-model false during swap', async () => {
    const ContainerA = makeEmitOnUnmountContainer('A')
    const ContainerB = makeEmitOnUnmountContainer('B')
    let dialog!: ReturnType<ReturnType<typeof createLayer>>

    const host = mountSetup(() => {
      dialog = createLayer(ContainerA)(MarkerContentA)
    })

    dialog.open({ props: { message: 'x' } })
    await flushPromises()
    expect(dialog.visible).toBe(true)
    expect(document.body.querySelector('.shell-a')).toBeTruthy()

    dialog.open({
      container: { component: ContainerB },
      props: { message: 'x' },
    })
    await flushPromises()

    expect(dialog.visible).toBe(true)
    expect(document.body.querySelector('.shell-b')).toBeTruthy()
    expect(document.body.querySelector('.shell-a')).toBeFalsy()

    host.destroy()
  })

  it('should still run user onInput when the old container emits during swap', async () => {
    const ContainerA = makeEmitOnUnmountContainer('A')
    const ContainerB = makeEmitOnUnmountContainer('B')
    const onInputA = vi.fn()
    let dialog!: ReturnType<ReturnType<typeof createLayer>>

    const host = mountSetup(() => {
      dialog = createLayer(ContainerA, {
        props: { onInput: onInputA },
      })(MarkerContentA)
    })

    dialog.open({ props: { message: 'x' } })
    await flushPromises()
    expect(onInputA).not.toHaveBeenCalled()

    dialog.open({
      container: { component: ContainerB },
      props: { message: 'x' },
    })
    await flushPromises()

    expect(onInputA).toHaveBeenCalledTimes(1)
    expect(onInputA).toHaveBeenCalledWith(false)
    expect(dialog.visible).toBe(true)
    expect(document.body.querySelector('.shell-a')).toBeFalsy()

    host.destroy()
  })
})
