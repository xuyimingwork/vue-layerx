import * as VueNS from 'vue'

/**
 * Vue 2.7 export shapes differ by build:
 * - ESM (`vue.runtime.esm.js`): `default` is the constructor (`config` / `extend`);
 *   named APIs (`useListeners` / `set` / `del`) live on the namespace only.
 * - UMD / CJS interop / global external: `default` is absent; the namespace itself
 *   is the constructor with all named APIs attached.
 */
export { VueNS }

/** Runtime constructor for `config` / `extend`; prefers the module `default` export. */
export const Vue = ((VueNS as unknown as { default?: typeof VueNS }).default ??
  VueNS) as typeof VueNS
