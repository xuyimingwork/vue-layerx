import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createLayer, type LayerInstance } from 'vue-layerx'
import { flushPromises } from '../helpers/dom'
import {
  makeMarkerContainer,
  makeMarkerContent,
} from '../fixtures/components'

type MarkerExposed = { marker: 'A' | 'B' }

/**
 * Same scenario / correct expectation as tests-vue2 container-ref-race.
 * Vue 3 typically unmounts then mounts here (passes today).
 */
describe('container ref race', () => {
  it('should keep dialog.container pointing at B after swap while visible', async () => {
    const ContainerA = makeMarkerContainer('A')
    const ContainerB = makeMarkerContainer('B')
    const Content = makeMarkerContent('A')
    const useLayer = createLayer(ContainerA)
    let dialog!: LayerInstance

    const Host = defineComponent({
      setup() {
        dialog = useLayer(Content)
        return () => h('motion-host')
      },
    })

    mount(Host)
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
  })
})
