import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue2'
import { configDefaults, defineConfig } from 'vitest/config'

const root = fileURLToPath(new URL('.', import.meta.url))
const vue2 = path.resolve(root, 'tests-vue2/node_modules/vue/dist/vue.runtime.esm.js')
// Root `vue` is 3.x. plugin-vue2 would otherwise compile SFCs with that compiler-sfc.
const vue2Compiler = createRequire(path.resolve(root, 'tests-vue2/package.json'))(
  'vue/compiler-sfc',
)

/**
 * Coverage-only: tests-vue2 cases with vue-layerx → src and vue → 2.7.
 * Dist gate remains `pnpm test:integration:vue2`.
 */
export default defineConfig({
  plugins: [vue({ compiler: vue2Compiler })],
  resolve: {
    alias: {
      'vue-layerx': path.resolve(root, 'src/index.ts'),
      '@': path.resolve(root, 'src'),
      '@tests-vue2': path.resolve(root, 'tests-vue2'),
      // Same physical 2.7 for both ids — avoid dual Vue copies
      vue: vue2,
      vue2,
    },
    dedupe: ['vue', 'vue2'],
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests-vue2/setup.ts'],
    include: [
      './tests-vue2/integration/**/*.test.ts',
      // Vue 2.7-only internals (excluded from main unit vitest)
      './src/**/__test__/**/*.vue2.test.ts',
    ],
    exclude: [
      ...configDefaults.exclude,
      // Dist-only check (reads dist/index.js): covered by the dist gate
      // `pnpm test:integration:vue2`, not by src-alias coverage runs.
      './tests-vue2/integration/entry-smoke.test.ts',
    ],
    // Inline vue-router so its `vue` imports go through the alias above and
    // share this package's Vue 2.7 runtime (composables need getCurrentInstance).
    server: {
      deps: {
        inline: [/vue-router/],
      },
    },
    coverage: {
      provider: 'v8',
      reportsDirectory: './coverage/integration-vue2',
      reporter: ['json', 'json-summary', 'text-summary'],
      include: ['src/**/*.ts'],
      exclude: [
        'src/**/__test__/**',
        'src/**/types/**',
        'src/compat/types.ts',
        'src/runtime/host/types.ts',
        'src/**/*.d.ts',
      ],
    },
  },
})
