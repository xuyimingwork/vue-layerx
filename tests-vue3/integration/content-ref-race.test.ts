import { defineComponent, h, onMounted } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createLayer, type LayerInstance } from 'vue-layerx'
import { flushPromises } from '../helpers/dom'
import {
  PersistentSlotContainer,
  makeMarkerContent,
} from '../fixtures/components'

type MarkerExposed = { marker: 'A' | 'B' }

/**
 * Same scenario / correct expectation as tests-vue2 content-ref-race.
 * Vue 3 Teleport path usually does not hit the late-null ordering here.
 */
describe('content ref race (PersistentSlotContainer)', () => {
  it('should keep dialog.content pointing at B after keyed close→open remount', async () => {
    const useLayer = createLayer(PersistentSlotContainer)
    const ContentA = makeMarkerContent('A')
    const ContentB = makeMarkerContent('B')
    let dialog!: LayerInstance

    const Host = defineComponent({
      setup() {
        dialog = useLayer()
        onMounted(() => {
          dialog.open({
            component: ContentA,
            props: { message: 'A' },
          })
        })
        return () => h('motion-host')
      },
    })

    mount(Host)
    await flushPromises()
    expect((dialog.content as MarkerExposed | null)?.marker).toBe('A')

    dialog.close()
    await flushPromises()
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
  })

  /**
   * Content remount advances content life only. Container instance stays —
   * its model close must still tear the layer down (split generations).
   */
  it('should still close via container model after keyed content remount', async () => {
    const useLayer = createLayer(PersistentSlotContainer)
    const ContentA = makeMarkerContent('A')
    const ContentB = makeMarkerContent('B')
    let dialog!: LayerInstance

    const Host = defineComponent({
      setup() {
        dialog = useLayer()
        onMounted(() => {
          dialog.open({
            component: ContentA,
            props: { message: 'A' },
          })
        })
        return () => h('motion-host')
      },
    })

    mount(Host)
    await flushPromises()
    expect(dialog.visible).toBe(true)

    dialog.close()
    await flushPromises()
    expect(dialog.visible).toBe(false)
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

    document.body.querySelector<HTMLButtonElement>('.close-via-model')?.click()
    await flushPromises()

    expect(dialog.visible).toBe(false)
    expect(dialog.content).toBeNull()
  })
})
