import type { Component } from 'vue'
import type { LayerHost } from '@/types/instance'

/**
 * Local components on the host internal instance. Globals stay on `appContext`.
 *
 * Vue 3 does not put the rendering component in its own `components` map.
 * Copy it under `name`, or SFC `__name` when `name` is absent, without
 * mutating the original map. No name → that map, unchanged.
 */
export function getHostComponents(
  host: LayerHost | null,
): Record<string, Component> | undefined {
  if (!host) return
  const { components, type } = host as {
    components?: Record<string, Component> | null
    type?: { name?: string; __name?: string } | null
  }
  const local = components || undefined
  const name = type?.name || type?.__name
  if (!type || !name) return local
  return { ...local, [name]: type as Component }
}
