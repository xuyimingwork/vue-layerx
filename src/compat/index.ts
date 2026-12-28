import { version } from 'vue'
import type { CompatH } from './types'
import type { MaybeRefOrGetter } from '@/types/instance'

import * as vue3Vnode from './vue3/vnode'
import * as vue2Vnode from './vue2/vnode'
import * as vue3Setup from './vue3/setup-instance'
import * as vue2Setup from './vue2/setup-instance'
import * as vue3Polyfill from './vue3/polyfill'
import * as vue2Polyfill from './vue2/polyfill'

export type { MaybeRefOrGetter, CompatH }

/** True when running under Vue 2.x (incl. 2.7). Bound once at module load. */
export const isVue2 = version.startsWith('2.')

export function compat<V2, V3>(v2: V2, v3: V3): V2 | V3 {
  if (isVue2) return v2
  return v3
}

const setup = compat(vue2Setup, vue3Setup)
const vnode = compat(vue2Vnode, vue3Vnode)
const polyfill = compat(vue2Polyfill, vue3Polyfill)

export const toValue = polyfill.toValue
export const set = polyfill.set
export const del = polyfill.del

export const hasSetupContext = setup.hasSetupContext
export const getSetupInstance = setup.getSetupInstance

export const DEFAULT_CONTAINER_MODEL = vnode.DEFAULT_CONTAINER_MODEL
export const toModelUpdateProp = vnode.toModelUpdateProp
export const ON_LIFE_CLAIM = vnode.ON_LIFE_CLAIM

export const h: CompatH = vnode.h as CompatH
export const normalizeComponentRoot = vnode.normalizeComponentRoot
export const resolveDynamicComponent = vnode.resolveDynamicComponent
export const useAttrs = vnode.useAttrs

export { VueNS, Vue } from './vue2/module'
