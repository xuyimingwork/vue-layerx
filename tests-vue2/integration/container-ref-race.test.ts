import { describe, expect, it } from 'vitest'
import { createLayer } from 'vue-layerx'
import { flushPromises, mountSetup } from '../helpers/dom'
import {
  makeMarkerContainer,
  makeMarkerContent,
} from '../fixtures/components'

type MarkerExposed = { marker: 'A' | 'B' }

/**
 * Swap container.component while visible. Same unguarded container function ref
 * as content: Vue 2 can mount B then unmount A → late null clears containerEl
 * while B is on screen.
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
})
