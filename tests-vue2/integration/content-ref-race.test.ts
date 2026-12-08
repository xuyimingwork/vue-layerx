import { ref } from 'vue'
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
 * bumps openId. Vue 2 mounts B before unmounting A; both would share a function
 * ref → late null from A clears the live instance.
 *
 * Asserts correct behavior (`content` → B). Stale ref(null) is gated by content life.
 */
describe('content ref race (PersistentSlotContainer, Vue 2.7)', () => {
  it(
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

  it(
    'should keep user props.ref pointing at B after keyed close→open remount',
    async () => {
      const ContentA = makeMarkerContent('A')
      const ContentB = makeMarkerContent('B')
      const userContent = ref<MarkerExposed | null>(null)
      let dialog!: ReturnType<ReturnType<typeof createLayer>>

      const host = mountSetup(() => {
        dialog = createLayer(PersistentSlotContainer)()
      })

      dialog.open({
        component: ContentA,
        props: { message: 'A', ref: userContent },
      })
      await flushPromises()

      expect(userContent.value?.marker).toBe('A')
      expect((dialog.content as MarkerExposed | null)?.marker).toBe('A')
      expect(userContent.value).toBe(dialog.content)

      dialog.close()
      await flushPromises()
      // Shell keeps content mounted while closed; public getter nulls via visible.
      expect(dialog.visible).toBe(false)
      expect(document.body.querySelector('.content-a')).toBeTruthy()
      expect(dialog.content).toBeNull()
      expect(userContent.value?.marker).toBe('A')

      dialog.open({
        component: ContentB,
        props: { message: 'B', ref: userContent },
      })
      await flushPromises()

      expect(document.body.querySelector('.content-b')).toBeTruthy()
      expect(document.body.querySelector('.content-a')).toBeFalsy()
      expect(userContent.value?.marker).toBe('B')
      expect((dialog.content as MarkerExposed | null)?.marker).toBe('B')
      expect(userContent.value).toBe(dialog.content)

      host.destroy()
    },
  )

  /**
   * Content remount advances content life only. Container instance stays —
   * its model close must still tear the layer down (split generations).
   */
  it(
    'should still close via container model after keyed content remount',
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

      dialog.close()
      await flushPromises()
      expect(dialog.visible).toBe(false)
      // Same shell stays mounted while closed.
      expect(document.body.querySelector('motion-dialog')).toBeTruthy()

      dialog.open({
        component: ContentB,
        props: { message: 'B' },
      })
      await flushPromises()

      expect(dialog.visible).toBe(true)
      expect(document.body.querySelector('.content-b')).toBeTruthy()
      expect(document.body.querySelector('.content-a')).toBeFalsy()
      expect((dialog.content as MarkerExposed | null)?.marker).toBe('B')

      document.body
        .querySelector<HTMLButtonElement>('.close-via-model')
        ?.click()
      await flushPromises()

      expect(dialog.visible).toBe(false)
      expect(dialog.content).toBeNull()

      host.destroy()
    },
  )
})
