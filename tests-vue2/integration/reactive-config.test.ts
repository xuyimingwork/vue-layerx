import { defineComponent, h, nextTick, onBeforeUnmount, ref } from 'vue'
import { describe, expect, it } from 'vitest'
import { createLayer, defineLayer } from 'vue-layerx'
import { flushPromises, mountSetup } from '../helpers/dom'
import {
  Container,
  ToggleDefaultSlotContainer,
  makeContent,
  queryBodyDialog,
} from '../fixtures/components'

describe('reactive layer config (Vue 2.7)', () => {
  it('should update content props from getter without re-open', async () => {
    const recordId = ref('a')
    let dialog!: ReturnType<ReturnType<typeof createLayer>>
    const host = mountSetup(() => {
      dialog = createLayer(Container)(makeContent(), () => ({
        props: { message: recordId.value },
      }))
    })

    dialog.open()
    await flushPromises()
    expect(document.body.querySelector('.msg')?.textContent).toBe('a')

    recordId.value = 'b'
    await nextTick()
    await flushPromises()
    expect(document.body.querySelector('.msg')?.textContent).toBe('b')
    host.destroy()
  })

  it('should update container title from defineLayer getter without remounting content', async () => {
    const left = ref(3)
    let setupCount = 0
    let dialog!: ReturnType<ReturnType<typeof createLayer>>

    const Content = defineComponent({
      name: 'CountdownContent',
      setup() {
        setupCount++
        defineLayer(() => ({
          props: { title: `left-${left.value}` },
        }))
        return () => h('span', { class: 'msg' }, 'body')
      },
    })

    const host = mountSetup(() => {
      dialog = createLayer(Container)(Content)
    })

    dialog.open()
    await flushPromises()
    expect(queryBodyDialog()?.getAttribute('data-title')).toBe('left-3')
    expect(setupCount).toBe(1)

    left.value = 2
    await nextTick()
    await flushPromises()
    expect(queryBodyDialog()?.getAttribute('data-title')).toBe('left-2')
    expect(setupCount).toBe(1)
    host.destroy()
  })

  describe('container default slot destroy while visible', () => {
    it('should clear dialog.content when shell hides default slot', async () => {
      const showDefault = ref(true)
      let setupCount = 0
      let unmountCount = 0
      let dialog!: ReturnType<ReturnType<typeof createLayer>>

      const Content = defineComponent({
        name: 'SlotToggleContent',
        setup() {
          setupCount++
          onBeforeUnmount(() => {
            unmountCount++
          })
          return () => h('span', { class: 'msg' }, 'alive')
        },
      })

      const host = mountSetup(() => {
        dialog = createLayer(ToggleDefaultSlotContainer)(Content, () => ({
          container: { props: { showDefault: showDefault.value } },
        }))
      })

      dialog.open()
      await flushPromises()

      expect(document.body.querySelector('motion-dialog')).toBeTruthy()
      expect(document.body.querySelector('.msg')?.textContent).toBe('alive')
      expect(dialog.content).not.toBeNull()
      expect(setupCount).toBe(1)
      expect(unmountCount).toBe(0)

      showDefault.value = false
      await nextTick()
      await flushPromises()

      expect(document.body.querySelector('motion-dialog')).toBeTruthy()
      expect(queryBodyDialog()?.getAttribute('data-show-default')).toBe('false')
      expect(document.body.querySelector('.msg')).toBeNull()
      expect(unmountCount).toBe(1)
      expect(setupCount).toBe(1)
      expect(dialog.visible).toBe(true)
      expect(dialog.content).toBeNull()

      host.destroy()
    })

    it('should restore dialog.content when default slot is shown again', async () => {
      const showDefault = ref(true)
      let setupCount = 0
      let dialog!: ReturnType<ReturnType<typeof createLayer>>

      const Content = defineComponent({
        name: 'SlotRemountContent',
        setup() {
          setupCount++
          const note = ref(`gen-${setupCount}`)
          return () => h('span', { class: 'msg' }, note.value)
        },
      })

      const host = mountSetup(() => {
        dialog = createLayer(ToggleDefaultSlotContainer)(Content, () => ({
          container: { props: { showDefault: showDefault.value } },
        }))
      })

      dialog.open()
      await flushPromises()
      expect(document.body.querySelector('.msg')?.textContent).toBe('gen-1')
      expect(dialog.content).not.toBeNull()
      expect(setupCount).toBe(1)

      showDefault.value = false
      await nextTick()
      await flushPromises()
      expect(document.body.querySelector('.msg')).toBeNull()
      expect(dialog.visible).toBe(true)
      expect(dialog.content).toBeNull()
      expect(setupCount).toBe(1)

      showDefault.value = true
      await nextTick()
      await flushPromises()
      expect(document.body.querySelector('.msg')?.textContent).toBe('gen-2')
      expect(dialog.content).not.toBeNull()
      expect(setupCount).toBe(2)

      host.destroy()
    })
  })
})
