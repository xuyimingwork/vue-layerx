import * as Vue from 'vue'

/** D0.19: `toValue` is Vue 3-only; read it from the namespace. */
const { toValue } = Vue
export { toValue }

/**
 * Add or replace a property on a reactive object.
 * Vue 3 Proxy observes plain assignment.
 */
export function set<T>(target: object, key: string | number, value: T): T {
  ;(target as Record<string | number, unknown>)[key] = value
  return value
}

/** Remove a property from a reactive object. */
export function del(target: object, key: string | number): void {
  delete (target as Record<string | number, unknown>)[key]
}
