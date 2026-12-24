import path from 'node:path'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue2'
import { defineConfig } from 'vitest/config'

const pkgRoot = fileURLToPath(new URL('.', import.meta.url))

/** Dist gate: resolve vue-layerx via package exports; pin vue to 2.7. */
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      // Root `vue2` npm alias → this package's vue@2.7 (same file as `vue`)
      vue: path.resolve(pkgRoot, 'node_modules/vue/dist/vue.runtime.esm.js'),
      vue2: path.resolve(pkgRoot, 'node_modules/vue/dist/vue.runtime.esm.js'),
    },
    dedupe: ['vue', 'vue2'],
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./setup.ts'],
    include: ['./integration/**/*.test.ts'],
    reporters: ['default', 'junit', 'json'],
    outputFile: {
      junit: '../reports/vue2.junit.xml',
      json: '../reports/test-stats/vue2.json',
    },
    // Inline vue-router so its `vue` imports go through the alias below and
    // share this package's Vue 2.7 runtime (composables need getCurrentInstance).
    server: {
      deps: {
        inline: [/vue-router/],
      },
    },
    typecheck: {
      enabled: true,
      include: ['./typecheck/**/*.test-d.ts'],
      tsconfig: './tsconfig.json',
    },
  },
})
