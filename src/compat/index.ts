import {
  isVue2,
  toValue,
  set,
  del,
  type MaybeRefOrGetter,
} from './polyfill'
import type { CompatH } from './types'

import * as vue3Platform from './vue3/platform'
import * as vue2Platform from './vue2/platform'
import * as vue3Setup from './vue3/setup-instance'
import * as vue2Setup from './vue2/setup-instance'

export { isVue2, toValue, set, del }
export type { MaybeRefOrGetter, CompatH }
export type { LayerHost } from '@/types/instance'

function compat<V2, V3>(v2: V2, v3: V3): V2 | V3 {
  if (isVue2) return v2
  return v3
}

const setup = compat(vue2Setup, vue3Setup)
const platform = compat(vue2Platform, vue3Platform)

export const hasSetupContext = setup.hasSetupContext
export const getSetupInstance = setup.getSetupInstance

export const DEFAULT_CONTAINER_MODEL = platform.DEFAULT_CONTAINER_MODEL
export const toModelUpdateProp = platform.toModelUpdateProp
export const ON_LIFE_CLAIM = platform.ON_LIFE_CLAIM

export const h: CompatH = platform.h as CompatH
export const toComponentRoot = platform.toComponentRoot
export const resolveDynamicComponent = platform.resolveDynamicComponent
export const useAttrs = platform.useAttrs
export { markLayerContent, isLayerContent } from '@/shared/layer-content'
