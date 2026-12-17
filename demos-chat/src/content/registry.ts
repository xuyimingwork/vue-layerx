import type { Component } from 'vue'
import { defineAsyncComponent } from 'vue'

const loaders = import.meta.glob<{ default: Component }>('./*.vue')

const asyncCache = new Map<string, Component>()

function findLoader(name: string) {
  const entry = Object.entries(loaders).find(([path]) => path.endsWith(`/${name}.vue`))
  if (!entry) throw new Error(`Unknown content: ${name}`)
  return entry[1]
}

export async function loadContent(name: string): Promise<Component> {
  const mod = await findLoader(name)()
  return mod.default
}

/** Cached async component for inline `<component :is>`. */
export function resolveContentComponent(name: string): Component {
  let cached = asyncCache.get(name)
  if (!cached) {
    cached = defineAsyncComponent(() => loadContent(name))
    asyncCache.set(name, cached)
  }
  return cached
}
