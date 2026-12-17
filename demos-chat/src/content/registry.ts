import type { Component } from 'vue'
import { defineAsyncComponent } from 'vue'

const loaders = import.meta.glob<{ default: Component }>('./*.vue')

/** File-stem → async content（`defineAsyncComponent` + `defineLayer`，见 ADR 0016）. */
export const contentComponents: Record<string, Component> = Object.fromEntries(
  Object.entries(loaders).map(([path, loader]) => {
    const name = path.match(/\/([^/]+)\.vue$/)?.[1]
    if (!name) throw new Error(`Bad content path: ${path}`)
    return [name, defineAsyncComponent(loader)]
  }),
)
