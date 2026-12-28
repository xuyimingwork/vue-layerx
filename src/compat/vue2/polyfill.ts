import { isRef } from 'vue'
import type { MaybeRefOrGetter } from '@/types/instance'
import { VueNS } from './module'

/** Polyfill of Vue 3 `toValue` (D0.9). Do not named-import `toValue` from `vue`. */
export function toValue<T>(source: MaybeRefOrGetter<T>): T {
  return typeof source === 'function'
    ? (source as () => T)()
    : isRef(source)
      ? source.value
      : source
}

/** D0.19 inverse: `set` / `del` are Vue 2.7-only; read them from the namespace. */
const { set, del } = VueNS as unknown as {
  set: <T>(target: object, key: string | number, value: T) => T
  del: (target: object, key: string | number) => void
}
export { set, del }
