import * as Vue from 'vue'
import type { Component } from 'vue'
import type { HostRootHandle, LayerHost } from '@/runtime/host/types'
import { getSetupInstance } from '@/compat/vue3/setup-instance'

export type { HostRootHandle }

const { createApp } = Vue

type Vue3AppContext = {
  app: object
  provides: Record<string | symbol, unknown>
}

type Vue3Host = {
  appContext: Vue3AppContext
  provides: Record<string | symbol, unknown>
}

const isDevToolsKey = (key: PropertyKey) =>
  typeof key === 'string' && key.startsWith('__VUE_DEVTOOLS')

/**
 * Inherit `host` appContext while keeping `instance.app` isolated for Vue DevTools:
 * - Set `instance.app`'s prototype to a proxied `host.app` so app-level plugin
 *   fields (e.g. vue-i18n) remain reachable.
 * - Shadow `__VUE_DEVTOOLS*` keys so DevTools tracks the layer as its own app
 *   instead of merging it into the host app record.
 */
function createAppContext(
  instance: Vue3AppContext,
  host: Vue3AppContext,
): Vue3AppContext {
  Object.setPrototypeOf(instance.app, new Proxy(host.app, {
    get(target, key) {
      return isDevToolsKey(key) ? undefined : Reflect.get(target, key, target)
    },
    has(target, key) {
      return isDevToolsKey(key) ? false : Reflect.has(target, key)
    },
  }))
  return Object.assign(Object.create(host), { app: instance.app })
}

function bridgeHost(instance: Vue3Host, host: Vue3Host | null) {
  if (!host) return

  instance.appContext = createAppContext(
    instance.appContext,
    host.appContext,
  )
  instance.provides = Object.create(host.provides)
}

/**
 * Vue 3: `createApp(root)`. Host bridging runs in `setup()` (call from root setup).
 */
export function createHostRoot({
  root,
  host,
}: {
  root: Component
  host: LayerHost | null
}): HostRootHandle {
  let app: { mount: (el: Element) => void; unmount: () => void } | null = null

  return {
    host,
    setup() {
      bridgeHost(
        getSetupInstance() as unknown as Vue3Host,
        host as Vue3Host | null,
      )
    },
    mount(el) {
      if (app) return
      app = createApp!(root)
      app.mount(el)
    },
    unmount() {
      if (!app) return
      app.unmount()
      app = null
    },
  }
}
