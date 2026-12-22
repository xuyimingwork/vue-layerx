/** Aligns with Vue 3 `@vue/shared` `isOn`. */
export function isOn(key: string): boolean {
  const c = key.charCodeAt(2)
  return (
    key.charCodeAt(0) === 111 /* o */ &&
    key.charCodeAt(1) === 110 /* n */ &&
    (c > 122 || c < 97) // not lowercase a-z
  )
}

/** `click` → `onClick`; `update:modelValue` → `onUpdate:modelValue`; `hook:created` → `onHook:created`. */
export function toOn(event: string): string {
  return `on${event.charAt(0).toUpperCase()}${event.slice(1)}`
}

/** `onClick` → `click`; `onUpdate:x` → `update:x`; `onHook:created` → `hook:created`. */
export function fromOn(on: string): string {
  return on[2]!.toLowerCase() + on.slice(3)
}

/** Dev-only warning; no-op in production. */
export function warn(message: string): void {
  if (typeof process !== 'undefined' && process.env?.NODE_ENV === 'production') return
  console.warn(`[vue-layerx] ${message}`)
}
