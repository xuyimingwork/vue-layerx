/**
 * D0.19: Vue 2.7 must be able to resolve / import the published entry
 * without static named imports of Vue 3-only APIs blowing up.
 */
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import * as Vue from 'vue'
import { describe, expect, it } from 'vitest'

function namedImportsFromVue(source: string): string[] {
  const names: string[] = []
  for (const match of source.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]vue['"]/g)) {
    for (const specifier of match[1].split(',')) {
      const imported = specifier.trim().split(/\s+as\s+/)[0]?.trim()
      if (imported) names.push(imported)
    }
  }
  return names
}

describe('vue-layerx entry (D0.19)', () => {
  it('should import public API under Vue 2.7', async () => {
    const mod = await import('vue-layerx')
    expect(typeof mod.createLayer).toBe('function')
    expect(typeof mod.defineLayer).toBe('function')
    expect(mod.LayerTemplate).toBeTruthy()
    expect(mod.LayerNoContainer).toBeTruthy()
    expect(mod.LayerConfirmError).toBeTruthy()
  })

  it('should only named-import Vue 2.7 exports from dist', () => {
    const require = createRequire(import.meta.url)
    const distDir = dirname(require.resolve('vue-layerx'))
    const esm = readFileSync(join(distDir, 'index.js'), 'utf8')
    const vueExports = Vue as Record<string, unknown>

    for (const name of namedImportsFromVue(esm)) {
      expect(
        vueExports[name],
        `dist/index.js named-imports "${name}" from vue, which Vue 2.7 does not export`,
      ).toBeDefined()
    }
  })
})
