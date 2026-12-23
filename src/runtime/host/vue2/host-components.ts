import type { Component } from 'vue'
import type { LayerHost } from '@/types/instance'

/**
 * Host `$options.components`, returned by reference.
 * Global components live on that object's prototype.
 */
export function getHostComponents(
  host: LayerHost | null,
): Record<string, Component> | undefined {
  if (!host) return
  return (host as { $options?: { components?: Record<string, Component> } }).$options?.components
}
