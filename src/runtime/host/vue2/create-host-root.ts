import * as Vue from 'vue'
import type { Component } from 'vue'
import type { HostRootHandle, LayerHost } from '@/runtime/host/types'

export type { HostRootHandle }

type HostVueConstructor = {
  extend: (options: unknown) => new (options?: object) => PlatformVm
}

type PlatformVm = {
  $mount: (el?: Element | string) => PlatformVm
  $destroy: () => void
  $el: Element
}

/** Prefer host app's Vue; fall back to this package's `vue` default export. */
function resolveHostConstructor(host: object | null): HostVueConstructor {
  const proxy = host as {
    $root?: { constructor?: HostVueConstructor }
  } | null
  if (proxy?.$root?.constructor) return proxy.$root.constructor
  return (Vue as unknown as { default: HostVueConstructor }).default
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
