import { describe, expect, it } from 'vitest'
import { createLayer } from 'vue-layerx'
import { flushPromises, mountSetup } from '../helpers/dom'
import {
  PersistentSlotContainer,
  makeMarkerContent,
} from '../fixtures/components'

type MarkerExposed = { marker: 'A' | 'B' }

/**
 * PersistentSlotContainer keeps nested content mounted while closed; close→open
 * bumps openId. Vue 2 mounts B before unmounting A; both share the instance
 * content function ref → late null from A clears contentEl.
 *
 * Asserts correct behavior (`content` → B). `it.fails` until the ref is guarded.
 */
describe('content ref race (PersistentSlotContainer, Vue 2.7)', () => {
  it.fails(
    'should keep dialog.content pointing at B after keyed close→open remount',
    async () => {
      const ContentA = makeMarkerContent('A')
      const ContentB = makeMarkerContent('B')
      let dialog!: ReturnType<ReturnType<typeof createLayer>>

      const host = mountSetup(() => {
        dialog = createLayer(PersistentSlotContainer)()
      })

      dialog.open({
        component: ContentA,
        props: { message: 'A' },
      })
      await flushPromises()

      expect(dialog.visible).toBe(true)
      expect(document.body.querySelector('.content-a')).toBeTruthy()
      expect((dialog.content as MarkerExposed | null)?.marker).toBe('A')

      dialog.close()
      await flushPromises()
      expect(dialog.visible).toBe(false)
      expect(document.body.querySelector('.content-a')).toBeTruthy()
      expect(dialog.content).toBeNull()

      dialog.open({
        component: ContentB,
        props: { message: 'B' },
      })
      await flushPromises()

      expect(dialog.visible).toBe(true)
      expect(document.body.querySelector('.content-b')).toBeTruthy()
      expect(document.body.querySelector('.content-a')).toBeFalsy()
      expect((dialog.content as MarkerExposed | null)?.marker).toBe('B')

      host.destroy()
    },
  )
})
