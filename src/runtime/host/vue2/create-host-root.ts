import type { Component } from 'vue'
import type { HostRootHandle, LayerHost } from '@/runtime/host/types'
import { Vue } from '@/compat'

export type { HostRootHandle }

type HostVueConstructor = {
  extend: (options: unknown) => new (options?: object) => PlatformVm
}

type PlatformVm = {
  $mount: (el?: Element | string) => PlatformVm
  $destroy: () => void
  $el: Element
}

function isVueConstructor(value: unknown): value is HostVueConstructor {
  return (
    typeof value === 'function' &&
    typeof (value as unknown as HostVueConstructor).extend === 'function'
  )
}

/**
 * Prefer host app's root Vue constructor; fall back to this package's Vue.
 * `host.constructor` is the host component's own `Vue.extend` subclass, so
 * extending from it would merge the host component's options into the layer
 * root; only `$root.constructor` is application-scoped.
 */
function resolveHostConstructor(host: object | null): HostVueConstructor {
  const rootConstructor = (
    host as { $root?: { constructor?: unknown } } | null
  )?.$root?.constructor
  return isVueConstructor(rootConstructor)
    ? rootConstructor
    : (Vue as unknown as HostVueConstructor)
}

/**
 * Vue 2.7: `HostVue.extend` + `parent`. Host is wired at construct time; `setup` is a no-op.
 */
export function createHostRoot({
  root,
  host,
}: {
  root: Component
  host: LayerHost | null
}): HostRootHandle {
  let vm: PlatformVm | null = null
  const HostVue = resolveHostConstructor(host)
  const Ctor = HostVue.extend(root)

  return {
    host,
    setup() {},
    mount(el) {
      if (vm) return
      vm = new Ctor(host ? { parent: host } : {})
      vm.$mount()
      el.appendChild(vm.$el)
    },
    unmount() {
      if (!vm) return
      vm.$destroy()
      vm = null
    },
  }
}
