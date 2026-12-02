import * as Vue from 'vue'
import type { Component } from 'vue'
import type { LayerHost, PlatformRootHandle } from '@/compat/types'
import { getSetupInstance } from './setup-instance'

export type { PlatformRootHandle }

const { createApp } = Vue

type Vue3Host = {
  appContext: {
    app?: object
    provides: Record<string | symbol, unknown>
  }
  provides: Record<string | symbol, unknown>
}

function shadowDevTools(hostApp: object): object {
  const isDevToolsKey = (key: PropertyKey) =>
    typeof key === 'string' && key.startsWith('__VUE_DEVTOOLS')

  return new Proxy(hostApp, {
    get(target, key) {
      if (isDevToolsKey(key)) return undefined
      return Reflect.get(target, key, target)
    },
    has(target, key) {
      if (isDevToolsKey(key)) return false
      return Reflect.has(target, key)
    },
    set(target, key, value, receiver) {
      if (isDevToolsKey(key)) {
        return Reflect.defineProperty(receiver, key, {
          value,
          writable: true,
          enumerable: true,
          configurable: true,
        })
      }
      return Reflect.set(target, key, value, receiver)
    },
  })
}

function bridgeHost(instance: Vue3Host, host: Vue3Host | null) {
  if (!host) return

  const app = instance.appContext.app
  if (app && host.appContext.app && app !== host.appContext.app) {
    Object.setPrototypeOf(app, shadowDevTools(host.appContext.app))
  }

  const appContext = Object.create(host.appContext) as Vue3Host['appContext']
  appContext.app = app
  appContext.provides = Object.create(host.provides)
  instance.appContext = appContext
  instance.provides = Object.create(host.provides)
}

/**
 * Vue 3: `createApp(root)`. Host bridging runs in `setup()` (call from root setup).
 */
export function createPlatformRoot({
  root,
  host,
}: {
  root: Component
  host: LayerHost | null
}): PlatformRootHandle {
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
