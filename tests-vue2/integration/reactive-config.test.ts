import {
  defineComponent,
  h,
  isRef,
  nextTick,
  onBeforeUnmount,
  ref,
  watch,
} from 'vue'
import { describe, expect, it } from 'vitest'
import { createLayer, defineLayer } from 'vue-layerx'
import { flushPromises, mountSetup } from '../helpers/dom'
import {
  Container,
  ToggleDefaultSlotContainer,
  makeContent,
  queryBodyDialog,
} from '../fixtures/components'

function createNestedRefProbe() {
  const seen: unknown[] = []
  const Content = defineComponent({
    name: 'NestedRefProbeContent',
    props: { message: null },
    setup(props) {
      watch(
        () => props.message,
        (value) => {
          seen.push(value)
        },
        { immediate: true },
      )
      return () =>
        h(
          'span',
          { class: 'msg' },
          isRef(props.message) ? 'got-ref' : String(props.message),
        )
    },
  })
  return { Content, seen }
}

async function expectNestedRefPassThrough(
  seen: unknown[],
  message: { value: string },
) {
  expect(document.body.querySelector('.msg')?.textContent).toBe('got-ref')
  const refHits = seen.filter((value) => isRef(value))
  expect(refHits.length).toBeGreaterThanOrEqual(1)
  expect(refHits[refHits.length - 1]).toBe(message)

  const before = seen.length
  message.value = 'b'
  await nextTick()
  await flushPromises()
  expect(document.body.querySelector('.msg')?.textContent).toBe('got-ref')
  expect(seen.some((value) => value === 'b')).toBe(false)
  expect(seen).toHaveLength(before)
}

describe('reactive layer config (Vue 2.7)', () => {
  it('should pass nested Ref from open through as-is and not treat it as live', async () => {
    const message = ref('a')
    const { Content, seen } = createNestedRefProbe()
    let dialog!: ReturnType<ReturnType<typeof createLayer>>

    const host = mountSetup(() => {
      dialog = createLayer(Container)(Content)
    })

    dialog.open({ props: { message } })
    await flushPromises()
    await expectNestedRefPassThrough(seen, message)
    host.destroy()
  })

  it('should pass nested Ref from useLayer through as-is and not treat it as live', async () => {
    const message = ref('a')
    const { Content, seen } = createNestedRefProbe()
    let dialog!: ReturnType<ReturnType<typeof createLayer>>

    const host = mountSetup(() => {
      dialog = createLayer(Container)(Content, { props: { message } })
    })

    dialog.open()
    await flushPromises()
    await expectNestedRefPassThrough(seen, message)
    host.destroy()
  })

  it('should pass nested Ref from createLayer through as-is and not treat it as live', async () => {
    const message = ref('a')
    const { Content, seen } = createNestedRefProbe()
    let dialog!: ReturnType<ReturnType<typeof createLayer>>

    const host = mountSetup(() => {
      dialog = createLayer(Container, {
        content: { props: { message } },
      })(Content)
    })

    dialog.open()
    await flushPromises()
    await expectNestedRefPassThrough(seen, message)
    host.destroy()
  })

  it('should pass nested Ref from defineLayer through as-is and not treat it as live', async () => {
    const message = ref('a')
    const seen: unknown[] = []
    let dialog!: ReturnType<ReturnType<typeof createLayer>>

    const Content = defineComponent({
      name: 'DefineNestedRefContent',
      props: { message: null },
      setup(props) {
        defineLayer({ content: { props: { message } } })
        watch(
          () => props.message,
          (value) => {
            seen.push(value)
          },
          { immediate: true },
        )
        return () =>
          h(
            'span',
            { class: 'msg' },
            isRef(props.message) ? 'got-ref' : String(props.message),
          )
      },
    })

    const host = mountSetup(() => {
      dialog = createLayer(Container)(Content)
    })

    dialog.open()
    await flushPromises()
    await expectNestedRefPassThrough(seen, message)
    host.destroy()
  })

  it('should keep open({ props: { message: message.value } }) as a snapshot', async () => {
    const message = ref('a')
    let dialog!: ReturnType<ReturnType<typeof createLayer>>
    const host = mountSetup(() => {
      dialog = createLayer(Container)(makeContent())
    })

    dialog.open({ props: { message: message.value } })
    await flushPromises()
    expect(document.body.querySelector('.msg')?.textContent).toBe('a')

    message.value = 'b'
    await nextTick()
    await flushPromises()
    expect(document.body.querySelector('.msg')?.textContent).toBe('a')
    host.destroy()
  })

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
