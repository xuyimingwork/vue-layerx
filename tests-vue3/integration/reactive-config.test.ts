import {
  defineComponent,
  h,
  isRef,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createLayer, defineLayer, type LayerInstance } from 'vue-layerx'
import { flushPromises } from '../helpers/dom'
import {
  Container,
  makeContent,
  queryBodyDialog,
  ToggleDefaultSlotContainer,
  ToggleDefaultSlotDrawerContainer,
} from '../fixtures/components'
import { DrawerContainer } from '../fixtures/layer-config'

/** Content nodes not under parking (visible / leaked). */
function queryAliveMsgs() {
  return Array.from(document.body.querySelectorAll('.msg')).filter(
    (el) => !el.closest('layer-content-parking'),
  )
}

function queryParkedMsgs() {
  return Array.from(document.body.querySelectorAll('layer-content-parking .msg'))
}

/** Probe: records prop values; renders `got-ref` when `message` is a Ref. */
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

/** Assert nested Ref is passed through as-is and changing `.value` does not re-push props. */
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

describe('reactive layer config', () => {
  describe('useLayer', () => {
    it('should update content props from getter without re-open', async () => {
      const useLayer = createLayer(Container)
      const Content = makeContent()
      const recordId = ref('a')
      let dialog!: LayerInstance

      const Host = defineComponent({
        setup() {
          dialog = useLayer(Content, () => ({
            props: { message: recordId.value },
          }))
          onMounted(() => dialog.open())
          return () => h('motion-host')
        },
      })

      mount(Host)
      await flushPromises()
      expect(document.body.querySelector('.msg')?.textContent).toBe('a')

      recordId.value = 'b'
      await nextTick()
      await flushPromises()
      expect(document.body.querySelector('.msg')?.textContent).toBe('b')
    })

    it('should pass nested Ref through as-is and not treat it as live use config', async () => {
      const useLayer = createLayer(Container)
      const message = ref('a')
      const { Content, seen } = createNestedRefProbe()
      let dialog!: LayerInstance

      const Host = defineComponent({
        setup() {
          dialog = useLayer(Content, { props: { message } })
          onMounted(() => dialog.open())
          return () => h('motion-host')
        },
      })

      mount(Host)
      await flushPromises()
      await expectNestedRefPassThrough(seen, message)
    })
  })

  describe('defineLayer', () => {
    it('should update container title from getter without remounting content', async () => {
      const useLayer = createLayer(Container)
      const left = ref(3)
      let setupCount = 0
      let dialog!: LayerInstance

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

      const Host = defineComponent({
        setup() {
          dialog = useLayer(Content)
          onMounted(() => dialog.open())
          return () => h('motion-host')
        },
      })

      mount(Host)
      await flushPromises()
      expect(queryBodyDialog()?.getAttribute('data-title')).toBe('left-3')
      expect(setupCount).toBe(1)

      left.value = 2
      await nextTick()
      await flushPromises()
      expect(queryBodyDialog()?.getAttribute('data-title')).toBe('left-2')
      expect(setupCount).toBe(1)
    })

    it('should pass nested Ref through as-is and not treat it as live define config', async () => {
      const useLayer = createLayer(Container)
      const message = ref('a')
      const seen: unknown[] = []
      let dialog!: LayerInstance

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

      const Host = defineComponent({
        setup() {
          dialog = useLayer(Content)
          onMounted(() => dialog.open())
          return () => h('motion-host')
        },
      })

      mount(Host)
      await flushPromises()
      await expectNestedRefPassThrough(seen, message)
    })
  })

  describe('createLayer', () => {
    it('should update create-tier container props from getter', async () => {
      const width = ref('400px')
      const useLayer = createLayer(Container, () => ({
        props: { width: width.value, title: 'factory' },
      }))
      let dialog!: LayerInstance

      const Host = defineComponent({
        setup() {
          dialog = useLayer(makeContent())
          onMounted(() => dialog.open({ props: { message: 'x' } }))
          return () => h('motion-host')
        },
      })

      mount(Host)
      await flushPromises()
      expect(queryBodyDialog()?.getAttribute('data-width')).toBe('400px')

      width.value = '600px'
      await nextTick()
      await flushPromises()
      expect(queryBodyDialog()?.getAttribute('data-width')).toBe('600px')
    })

    it('should pass nested Ref through as-is and not treat it as live create config', async () => {
      const message = ref('a')
      const { Content, seen } = createNestedRefProbe()
      const useLayer = createLayer(Container, {
        content: { props: { message } },
      })
      let dialog!: LayerInstance

      const Host = defineComponent({
        setup() {
          dialog = useLayer(Content)
          onMounted(() => dialog.open())
          return () => h('motion-host')
        },
      })

      mount(Host)
      await flushPromises()
      await expectNestedRefPassThrough(seen, message)
    })
  })

  describe('open', () => {
    it('should pass nested Ref through as-is and not treat it as live open config', async () => {
      const useLayer = createLayer(Container)
      const message = ref('a')
      const { Content, seen } = createNestedRefProbe()
      let dialog!: LayerInstance

      const Host = defineComponent({
        setup() {
          dialog = useLayer(Content)
          onMounted(() => dialog.open({ props: { message } }))
          return () => h('motion-host')
        },
      })

      mount(Host)
      await flushPromises()
      await expectNestedRefPassThrough(seen, message)
    })

    it('should keep open({ props: { message: message.value } }) as a snapshot', async () => {
      const useLayer = createLayer(Container)
      const message = ref('a')
      let dialog!: LayerInstance

      const Host = defineComponent({
        setup() {
          dialog = useLayer(makeContent())
          onMounted(() => dialog.open({ props: { message: message.value } }))
          return () => h('motion-host')
        },
      })

      mount(Host)
      await flushPromises()
      expect(document.body.querySelector('.msg')?.textContent).toBe('a')

      message.value = 'b'
      await nextTick()
      await flushPromises()
      expect(document.body.querySelector('.msg')?.textContent).toBe('a')
    })
  })

  describe('clone', () => {
    it('should keep following parent use for fields not overridden', async () => {
      const useLayer = createLayer(Container)
      const locale = ref('zh')
      const otherId = ref('2')
      let parent!: LayerInstance
      let child!: LayerInstance

      const Host = defineComponent({
        setup() {
          parent = useLayer(makeContent(), () => ({
            props: { message: `id-1-${locale.value}` },
          }))
          child = parent.clone(() => ({
            props: { message: `id-${otherId.value}-${locale.value}` },
          }))
          onMounted(() => {
            parent.open()
            child.open()
          })
          return () => h('motion-host')
        },
      })

      mount(Host)
      await flushPromises()

      const msgs = [...document.body.querySelectorAll('.msg')].map((el) => el.textContent)
      expect(msgs).toContain('id-1-zh')
      expect(msgs).toContain('id-2-zh')

      locale.value = 'en'
      await nextTick()
      await flushPromises()

      const msgsAfter = [...document.body.querySelectorAll('.msg')].map((el) => el.textContent)
      expect(msgsAfter).toContain('id-1-en')
      expect(msgsAfter).toContain('id-2-en')
    })
  })

  describe('container.component swap while visible', () => {
    it('should preserve content local state when container.component changes', async () => {
      const useLayer = createLayer(Container)
      const asDrawer = ref(false)
      let setupCount = 0
      let dialog!: LayerInstance

      const Content = defineComponent({
        name: 'StatefulContent',
        setup() {
          setupCount++
          const note = ref('initial')
          return () =>
            h('motion-div', { class: 'content' }, [
              h('span', { class: 'note' }, note.value),
              h(
                'button',
                {
                  class: 'edit-note',
                  onClick: () => {
                    note.value = 'edited'
                  },
                },
                'edit',
              ),
            ])
        },
      })

      const Host = defineComponent({
        setup() {
          dialog = useLayer(Content, () => ({
            container: {
              component: asDrawer.value ? DrawerContainer : Container,
              props: asDrawer.value ? { size: '80%' } : {},
            },
          }))
          onMounted(() => dialog.open())
          return () => h('motion-host')
        },
      })

      mount(Host)
      await flushPromises()

      expect(document.body.querySelector('motion-dialog')).toBeTruthy()
      expect(document.body.querySelector('motion-drawer')).toBeNull()
      expect(document.body.querySelector('.note')?.textContent).toBe('initial')
      expect(setupCount).toBe(1)

      document.body.querySelector('.edit-note')?.dispatchEvent(new MouseEvent('click'))
      await nextTick()
      expect(document.body.querySelector('.note')?.textContent).toBe('edited')
      expect(setupCount).toBe(1)

      asDrawer.value = true
      await nextTick()
      await flushPromises()

      expect(document.body.querySelector('motion-drawer')).toBeTruthy()
      expect(document.body.querySelector('motion-dialog')).toBeNull()
      expect(document.body.querySelector('motion-drawer')?.getAttribute('data-size')).toBe(
        '80%',
      )
      expect(document.body.querySelector('.note')?.textContent).toBe('edited')
      expect(setupCount).toBe(1)
    })
  })

  /**
   * Default-slot lifecycle (independent of visible):
   * - deferred default → no content until slot appears
   * - same container.component drops default → destroy content (no parking)
   * - container.component swap → park / preserve (covered above)
   * - swap onto container whose default is deferred → park until slot appears
   */
  describe('container default slot deferred appearance', () => {
    it('should park content when swapping onto a container without default slot yet', async () => {
      const useLayer = createLayer(Container)
      const asDrawer = ref(false)
      const showDefault = ref(false)
      let setupCount = 0
      let dialog!: LayerInstance

      const Content = defineComponent({
        name: 'ParkAcrossSwapContent',
        setup() {
          setupCount++
          const note = ref('initial')
          return () =>
            h('motion-div', { class: 'content' }, [
              h('span', { class: 'msg note' }, note.value),
              h(
                'button',
                {
                  class: 'edit-note',
                  onClick: () => {
                    note.value = 'edited'
                  },
                },
                'edit',
              ),
            ])
        },
      })

      const Host = defineComponent({
        setup() {
          dialog = useLayer(Content, () => ({
            container: asDrawer.value
              ? {
                  component: ToggleDefaultSlotDrawerContainer,
                  props: {
                    showDefault: showDefault.value,
                    size: '80%',
                  },
                }
              : {
                  component: Container,
                },
          }))
          onMounted(() => dialog.open())
          return () => h('motion-host')
        },
      })

      mount(Host)
      await flushPromises()

      expect(document.body.querySelector('motion-dialog')).toBeTruthy()
      expect(queryAliveMsgs()).toHaveLength(1)
      expect(queryParkedMsgs()).toHaveLength(0)
      expect(setupCount).toBe(1)

      document.body.querySelector('.edit-note')?.dispatchEvent(new MouseEvent('click'))
      await nextTick()
      expect(document.body.querySelector('.note')?.textContent).toBe('edited')

      asDrawer.value = true
      await nextTick()
      await flushPromises()

      expect(document.body.querySelector('motion-drawer')).toBeTruthy()
      expect(document.body.querySelector('motion-dialog')).toBeNull()
      expect(
        document.body.querySelector('motion-drawer')?.getAttribute('data-show-default'),
      ).toBe('false')
      expect(queryAliveMsgs()).toHaveLength(0)
      expect(queryParkedMsgs()).toHaveLength(1)
      expect(queryParkedMsgs()[0]?.textContent).toBe('edited')
      expect(setupCount).toBe(1)

      showDefault.value = true
      await nextTick()
      await flushPromises()

      expect(
        document.body.querySelector('motion-drawer')?.getAttribute('data-show-default'),
      ).toBe('true')
      expect(queryParkedMsgs()).toHaveLength(0)
      expect(queryAliveMsgs()).toHaveLength(1)
      expect(document.body.querySelector('motion-drawer .note')?.textContent).toBe(
        'edited',
      )
      expect(setupCount).toBe(1)
    })

    it('should not mount content until default slot appears', async () => {
      const useLayer = createLayer(ToggleDefaultSlotContainer)
      const showDefault = ref(false)
      let setupCount = 0
      let dialog!: LayerInstance

      const Content = defineComponent({
        name: 'DeferredSlotContent',
        setup() {
          setupCount++
          return () => h('span', { class: 'msg' }, 'deferred')
        },
      })

      const Host = defineComponent({
        setup() {
          dialog = useLayer(Content, () => ({
            container: { props: { showDefault: showDefault.value } },
          }))
          onMounted(() => dialog.open())
          return () => h('motion-host')
        },
      })

      mount(Host)
      await flushPromises()

      expect(document.body.querySelector('motion-dialog')).toBeTruthy()
      expect(queryBodyDialog()?.getAttribute('data-show-default')).toBe('false')
      expect(queryAliveMsgs()).toHaveLength(0)
      expect(queryParkedMsgs()).toHaveLength(0)
      expect(setupCount).toBe(0)

      showDefault.value = true
      await nextTick()
      await flushPromises()

      expect(queryBodyDialog()?.getAttribute('data-show-default')).toBe('true')
      expect(document.body.querySelector('.msg')?.textContent).toBe('deferred')
      expect(queryParkedMsgs()).toHaveLength(0)
      expect(setupCount).toBe(1)
    })
  })

  describe('container default slot destroy while visible', () => {
    it('should destroy content when same container hides default slot', async () => {
      const useLayer = createLayer(ToggleDefaultSlotContainer)
      const showDefault = ref(true)
      let setupCount = 0
      let unmountCount = 0
      let dialog!: LayerInstance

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

      const Host = defineComponent({
        setup() {
          dialog = useLayer(Content, () => ({
            container: { props: { showDefault: showDefault.value } },
          }))
          onMounted(() => dialog.open())
          return () => h('motion-host')
        },
      })

      mount(Host)
      await flushPromises()

      expect(document.body.querySelector('motion-dialog')).toBeTruthy()
      expect(queryAliveMsgs()).toHaveLength(1)
      expect(dialog.content).not.toBeNull()
      expect(setupCount).toBe(1)
      expect(unmountCount).toBe(0)

      showDefault.value = false
      await nextTick()
      await flushPromises()

      expect(document.body.querySelector('motion-dialog')).toBeTruthy()
      expect(queryBodyDialog()?.getAttribute('data-show-default')).toBe('false')
      expect(queryAliveMsgs()).toHaveLength(0)
      expect(queryParkedMsgs()).toHaveLength(0)
      expect(unmountCount).toBe(1)
      expect(setupCount).toBe(1)
      // Shell still open (visible); content unmounted via missing default slot
      expect(dialog.visible).toBe(true)
      expect(dialog.content).toBeNull()
    })

    it('should remount content when default slot is shown again', async () => {
      const useLayer = createLayer(ToggleDefaultSlotContainer)
      const showDefault = ref(true)
      let setupCount = 0
      let dialog!: LayerInstance

      const Content = defineComponent({
        name: 'SlotRemountContent',
        setup() {
          setupCount++
          const note = ref(`gen-${setupCount}`)
          return () => h('span', { class: 'msg' }, note.value)
        },
      })

      const Host = defineComponent({
        setup() {
          dialog = useLayer(Content, () => ({
            container: { props: { showDefault: showDefault.value } },
          }))
          onMounted(() => dialog.open())
          return () => h('motion-host')
        },
      })

      mount(Host)
      await flushPromises()
      expect(document.body.querySelector('.msg')?.textContent).toBe('gen-1')
      expect(setupCount).toBe(1)
      expect(dialog.content).not.toBeNull()

      showDefault.value = false
      await nextTick()
      await flushPromises()
      expect(queryAliveMsgs()).toHaveLength(0)
      expect(queryParkedMsgs()).toHaveLength(0)
      expect(setupCount).toBe(1)
      expect(dialog.visible).toBe(true)
      expect(dialog.content).toBeNull()

      showDefault.value = true
      await nextTick()
      await flushPromises()
      expect(document.body.querySelector('.msg')?.textContent).toBe('gen-2')
      expect(dialog.content).not.toBeNull()
      expect(setupCount).toBe(2)
      expect(queryParkedMsgs()).toHaveLength(0)
    })
  })

  describe('close without content leak', () => {
    it('should destroy content when container destroys slot on close', async () => {
      const useLayer = createLayer(Container)
      let setupCount = 0
      let unmountCount = 0
      let dialog!: LayerInstance

      const Content = defineComponent({
        name: 'CloseDestroyContent',
        setup() {
          setupCount++
          onBeforeUnmount(() => {
            unmountCount++
          })
          return () => h('span', { class: 'msg' }, 'secret-note')
        },
      })

      const Host = defineComponent({
        setup() {
          dialog = useLayer(Content)
          onMounted(() => dialog.open())
          return () => h('motion-host')
        },
      })

      mount(Host)
      await flushPromises()

      expect(document.body.querySelector('motion-dialog')).toBeTruthy()
      expect(document.body.querySelector('.msg')?.textContent).toBe('secret-note')
      expect(setupCount).toBe(1)

      dialog.close()
      await nextTick()
      await flushPromises()

      expect(document.body.querySelector('motion-dialog')).toBeNull()
      expect(queryAliveMsgs()).toHaveLength(0)
      expect(queryParkedMsgs()).toHaveLength(0)
      expect(unmountCount).toBe(1)
    })

    it('should destroy content when closing while parked after container swap', async () => {
      const useLayer = createLayer(Container)
      const asDrawer = ref(false)
      const showDefault = ref(false)
      let setupCount = 0
      let unmountCount = 0
      let dialog!: LayerInstance

      const Content = defineComponent({
        name: 'ParkThenCloseContent',
        setup() {
          setupCount++
          onBeforeUnmount(() => {
            unmountCount++
          })
          return () => h('span', { class: 'msg' }, 'parked-secret')
        },
      })

      const Host = defineComponent({
        setup() {
          dialog = useLayer(Content, () => ({
            container: asDrawer.value
              ? {
                  component: ToggleDefaultSlotDrawerContainer,
                  props: {
                    showDefault: showDefault.value,
                    size: '80%',
                  },
                }
              : {
                  component: Container,
                },
          }))
          onMounted(() => dialog.open())
          return () => h('motion-host')
        },
      })

      mount(Host)
      await flushPromises()

      expect(queryAliveMsgs()).toHaveLength(1)
      expect(queryParkedMsgs()).toHaveLength(0)
      expect(setupCount).toBe(1)
      expect(unmountCount).toBe(0)

      asDrawer.value = true
      await nextTick()
      await flushPromises()

      expect(queryAliveMsgs()).toHaveLength(0)
      expect(queryParkedMsgs()).toHaveLength(1)
      expect(queryParkedMsgs()[0]?.textContent).toBe('parked-secret')
      expect(setupCount).toBe(1)
      expect(unmountCount).toBe(0)

      dialog.close()
      await nextTick()
      await flushPromises()

      expect(document.body.querySelector('motion-drawer')).toBeNull()
      expect(document.body.querySelector('motion-dialog')).toBeNull()
      expect(queryAliveMsgs()).toHaveLength(0)
      expect(queryParkedMsgs()).toHaveLength(0)
      expect(unmountCount).toBe(1)
    })
  })
})
