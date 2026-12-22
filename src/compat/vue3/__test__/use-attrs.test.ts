import { defineComponent, h, nextTick, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { toValue } from '@/compat/polyfill'
import { useAttrs } from '../platform'

describe('useAttrs (Vue 3)', () => {
  it('should return live attrs including onXxx listeners', async () => {
    const title = ref('Hi')
    const clicks: string[] = []
    const seen: Record<string, unknown>[] = []

    const Child = defineComponent({
      inheritAttrs: false,
      setup() {
        const attrs = useAttrs()
        return () => {
          const current = toValue(attrs)
          seen.push({ title: current.title, onClick: current.onClick })
          return h('span', { class: 'child' }, String(current.title ?? ''))
        }
      },
    })

    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(Child, {
              title: title.value,
              onClick: () => clicks.push('clicked'),
            })
        },
      }),
    )

    expect(seen[0]?.onClick).toBeTypeOf('function')
    expect(wrapper.get('.child').text()).toBe('Hi')

    title.value = 'Updated'
    await nextTick()
    expect(wrapper.get('.child').text()).toBe('Updated')
    wrapper.unmount()
  })
})
