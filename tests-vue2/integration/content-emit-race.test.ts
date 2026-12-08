import { defineComponent, h, onBeforeUnmount } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { createLayer } from 'vue-layerx'
import { flushPromises, mountSetup } from '../helpers/dom'
import { PersistentSlotContainer } from '../fixtures/components'

/**
 * PersistentSlotContainer keeps nested content mounted while closed; close→open
 * bumps openId. Vue 2 mounts B before unmounting A.
 *
 * A's beforeUnmount still owns its vnode listeners; emitting there is correct
 * instance semantics (user onDone should run). closeOn's layer.close() is shared
 * across opens and must not tear down B — that part is `it.fails` until guarded.
 */
function makeEmitOnUnmountContent(marker: 'A' | 'B') {
  return defineComponent({
    name: `EmitOnUnmountContent${marker}`,
    emits: ['done'],
    setup(_props, { emit }) {
      onBeforeUnmount(() => {
        emit('done', { from: marker })
      })
      return () =>
        h('motion-div', { class: `content content-${marker.toLowerCase()}` }, [
          h('span', { class: 'msg' }, marker),
        ])
    },
  })
}

describe('content emit race (PersistentSlotContainer, Vue 2.7)', () => {
  it.fails(
    'should keep layer open when old content emits closeOn during keyed remount',
    async () => {
      const ContentA = makeEmitOnUnmountContent('A')
      const ContentB = makeEmitOnUnmountContent('B')
      let dialog!: ReturnType<ReturnType<typeof createLayer>>

      const host = mountSetup(() => {
        dialog = createLayer(PersistentSlotContainer)()
      })

      dialog.open({
        component: ContentA,
        closeOn: ['done'],
      })
      await flushPromises()

      expect(dialog.visible).toBe(true)
      expect(document.body.querySelector('.content-a')).toBeTruthy()

      dialog.close()
      await flushPromises()
      expect(dialog.visible).toBe(false)
      // Shell keeps A mounted while closed — no unmount emit yet.
      expect(document.body.querySelector('.content-a')).toBeTruthy()

      dialog.open({
        component: ContentB,
        closeOn: ['done'],
      })
      await flushPromises()

      // Correct: B stays open; A's late closeOn must not call layer.close().
      expect(dialog.visible).toBe(true)
      expect(document.body.querySelector('.content-b')).toBeTruthy()
      expect(document.body.querySelector('.content-a')).toBeFalsy()

      host.destroy()
    },
  )

  it('should still run user onDone when old content emits during keyed remount', async () => {
    const ContentA = makeEmitOnUnmountContent('A')
    const ContentB = makeEmitOnUnmountContent('B')
    const onDoneA = vi.fn()
    const onDoneB = vi.fn()
    let dialog!: ReturnType<ReturnType<typeof createLayer>>

    const host = mountSetup(() => {
      dialog = createLayer(PersistentSlotContainer)()
    })

    dialog.open({
      component: ContentA,
      props: { onDone: onDoneA },
      closeOn: ['done'],
    })
    await flushPromises()
    expect(onDoneA).not.toHaveBeenCalled()

    dialog.close()
    await flushPromises()
    // Shell keeps A mounted — user listener must not run yet.
    expect(onDoneA).not.toHaveBeenCalled()

    dialog.open({
      component: ContentB,
      props: { onDone: onDoneB },
      closeOn: ['done'],
    })
    await flushPromises()

    // A unmounts after B mounts; A's instance emit should still notify onDoneA.
    expect(onDoneA).toHaveBeenCalledTimes(1)
    expect(onDoneA).toHaveBeenCalledWith({ from: 'A' })
    expect(onDoneB).not.toHaveBeenCalled()
    expect(document.body.querySelector('.content-a')).toBeFalsy()

    host.destroy()
  })
})
