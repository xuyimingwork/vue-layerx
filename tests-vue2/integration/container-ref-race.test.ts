import { ref } from 'vue'
import { describe, expect, it } from 'vitest'
import { createLayer } from 'vue-layerx'
import { flushPromises, mountSetup } from '../helpers/dom'
import {
  makeMarkerContainer,
  makeMarkerContent,
} from '../fixtures/components'

type MarkerExposed = { marker: 'A' | 'B' }

/**
 * Swap container.component while visible. Vue 2 can mount B then unmount A →
 * late null would clear the live container ref (internal and user).
 *
 * Asserts correct behavior (`container` → B). `it.fails` until the ref is guarded.
 */
describe('container ref race (Vue 2.7)', () => {
  it.fails(
    'should keep dialog.container pointing at B after swap while visible',
    async () => {
      const ContainerA = makeMarkerContainer('A')
      const ContainerB = makeMarkerContainer('B')
      const Content = makeMarkerContent('A')
      let dialog!: ReturnType<ReturnType<typeof createLayer>>

      const host = mountSetup(() => {
        dialog = createLayer(ContainerA)(Content)
      })

      dialog.open({ props: { message: 'x' } })
      await flushPromises()
      expect(document.body.querySelector('[data-container="A"]')).toBeTruthy()
      expect((dialog.container as MarkerExposed | null)?.marker).toBe('A')

      dialog.open({
        container: { component: ContainerB },
        props: { message: 'x' },
      })
      await flushPromises()

      expect(document.body.querySelector('[data-container="B"]')).toBeTruthy()
      expect(document.body.querySelector('[data-container="A"]')).toBeFalsy()
      expect((dialog.container as MarkerExposed | null)?.marker).toBe('B')

      host.destroy()
    },
  )

  it.fails(
    'should keep user container props.ref pointing at B after swap while visible',
    async () => {
      const ContainerA = makeMarkerContainer('A')
      const ContainerB = makeMarkerContainer('B')
      const Content = makeMarkerContent('A')
      const userContainer = ref<MarkerExposed | null>(null)
      let dialog!: ReturnType<ReturnType<typeof createLayer>>

      const host = mountSetup(() => {
        dialog = createLayer(ContainerA, {
          props: { ref: userContainer },
        })(Content)
      })

      dialog.open({ props: { message: 'x' } })
      await flushPromises()
      expect(userContainer.value?.marker).toBe('A')
      expect((dialog.container as MarkerExposed | null)?.marker).toBe('A')
      expect(userContainer.value).toBe(dialog.container)

      dialog.open({
        container: {
          component: ContainerB,
          props: { ref: userContainer },
        },
        props: { message: 'x' },
      })
      await flushPromises()

      expect(document.body.querySelector('[data-container="B"]')).toBeTruthy()
      expect(document.body.querySelector('[data-container="A"]')).toBeFalsy()
      expect(userContainer.value?.marker).toBe('B')
      expect((dialog.container as MarkerExposed | null)?.marker).toBe('B')
      expect(userContainer.value).toBe(dialog.container)

      host.destroy()
    },
  )
})
