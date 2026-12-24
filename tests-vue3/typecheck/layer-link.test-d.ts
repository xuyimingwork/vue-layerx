/**
 * Vue 3: published `.d.ts` must expose `createLayerLink()` returning
 * `LayerLink`, whose `getLinkProp` reads a peeled container prop by name.
 */
import { describe, expectTypeOf, test } from 'vitest'
import { defineComponent, h } from 'vue'
import { createLayerLink } from 'vue-layerx'
import type {
  LayerLink,
  LinkAs,
  LinkData,
  LinkPropGetter,
} from 'vue-layerx'

const Dialog = defineComponent({ name: 'Dialog', setup: () => () => null })

describe('createLayerLink (Vue 3 dist)', () => {
  test('returns the LayerLink shape', () => {
    expectTypeOf(createLayerLink()).toEqualTypeOf<LayerLink>()
  })

  test('getLinkProp reads a prop, returning T with a default and unknown without', () => {
    const { getLinkProp } = createLayerLink()
    expectTypeOf(getLinkProp).toEqualTypeOf<LinkPropGetter>()
    expectTypeOf(getLinkProp('title', '默认')).toBeString()
    expectTypeOf(getLinkProp('count', 0)).toBeNumber()
    expectTypeOf(getLinkProp('missing')).toBeUnknown()
  })

  test('getLink returns peeled container props and slots', () => {
    const { getLink } = createLayerLink()
    expectTypeOf(getLink).toEqualTypeOf<() => LinkData>()
    expectTypeOf(getLink().props).toEqualTypeOf<LinkData['props']>()
    expectTypeOf(getLink().props.title).toBeUnknown()
    expectTypeOf(getLink().slots).toEqualTypeOf<LinkData['slots']>()
    expectTypeOf(getLink().slots.footer).toBeCallableWith()
  })

  test('LinkAs accepts component, string, and VNode', () => {
    expectTypeOf(Dialog).toExtend<LinkAs>()
    expectTypeOf('named-dialog').toExtend<LinkAs>()
    expectTypeOf(h('div')).toExtend<LinkAs>()
  })
})
