import {
  isVue2,
  toValue,
  set,
  del,
  type MaybeRefOrGetter,
} from './polyfill'
import type { CompatH } from './types'

import * as vue3Vnode from './vue3/vnode'
import * as vue2Vnode from './vue2/vnode'
import * as vue3Setup from './vue3/setup-instance'
import * as vue2Setup from './vue2/setup-instance'

export { isVue2, toValue, set, del }
export type { MaybeRefOrGetter, CompatH }

function compat<V2, V3>(v2: V2, v3: V3): V2 | V3 {
  if (isVue2) return v2
  return v3
}

const setup = compat(vue2Setup, vue3Setup)
const vnode = compat(vue2Vnode, vue3Vnode)

export const hasSetupContext = setup.hasSetupContext
export const getSetupInstance = setup.getSetupInstance

export const DEFAULT_CONTAINER_MODEL = vnode.DEFAULT_CONTAINER_MODEL
export const toModelUpdateProp = vnode.toModelUpdateProp
export const ON_LIFE_CLAIM = vnode.ON_LIFE_CLAIM

export const h: CompatH = vnode.h as CompatH
export const toComponentRoot = vnode.toComponentRoot
export const resolveDynamicComponent = vnode.resolveDynamicComponent
export const useAttrs = vnode.useAttrs
