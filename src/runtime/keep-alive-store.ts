import {
  computed,
  getCurrentScope,
  onActivated,
  onDeactivated,
  onUnmounted,
  shallowRef,
  type EffectScope,
} from 'vue'

/**
 * Scope-keyed store registry with one active pointer, for hosts whose setup
 * instances can be cached by KeepAlive (activation / deactivation instead of
 * mount / unmount).
 *
 * `store` follows the active scope. `useScopeStore` registers the current setup
 * scope's store and binds activation to the component lifecycle: activate on
 * setup (so non-KeepAlive hosts project on first render), follow
 * `onActivated` / `onDeactivated`, and drop the entry on `onUnmounted`.
 */
export function createKeepAliveStore<T>(create: () => T) {
  const stores = new Map<EffectScope, T>()
  const active = shallowRef<EffectScope | null>(null)

  // Invariant: only registered scopes become active (`activate` runs after
  // `getOrAdd`), so the lookup is always defined when `active` is set.
  const store = computed<T | null>(() => {
    const scope = active.value
    return scope ? stores.get(scope)! : null
  })

  function getOrAdd(scope: EffectScope): T {
    if (!stores.has(scope)) stores.set(scope, create())
    return stores.get(scope)!
  }

  function activate(scope: EffectScope) {
    active.value = scope
  }

  function deactivate(scope: EffectScope) {
    if (active.value === scope) active.value = null
  }

  function remove(scope: EffectScope) {
    deactivate(scope)
    stores.delete(scope)
  }

  /**
   * Bind the current setup scope's store to the component lifecycle.
   * Must be called synchronously inside component setup.
   */
  function useScopeStore(): T {
    const scope = getCurrentScope()!
    const value = getOrAdd(scope)
    // Activate synchronously so non-KeepAlive hosts project on first render.
    activate(scope)
    onActivated(() => activate(scope))
    onDeactivated(() => deactivate(scope))
    onUnmounted(() => remove(scope))
    return value
  }

  return { store, useScopeStore }
}
