import { isVue2 } from '@/compat'
import { createHostRoot as createHostRootVue2 } from './vue2/create-host-root'
import { createHostRoot as createHostRootVue3 } from './vue3/create-host-root'
import { getHostComponents as getHostComponentsVue2 } from './vue2/host-components'
import { getHostComponents as getHostComponentsVue3 } from './vue3/host-components'

export type { HostRootHandle, LayerHost } from './types'

/** Vue 2: extend + parent. Vue 3: createApp + appContext bridge. Bound once at module load. */
export const createHostRoot = isVue2 ? createHostRootVue2 : createHostRootVue3

export const getHostComponents = isVue2
  ? getHostComponentsVue2
  : getHostComponentsVue3
