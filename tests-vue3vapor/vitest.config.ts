import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

// Vue 3.6 exposes vapor APIs (`vaporInteropPlugin`, `template`, ...) in the
// browser/bundler builds; Node's default `vue` entry is the CJS build without them.
// Alias `vue` to the vapor-enabled ESM build and inline Vue so Vite transforms it.
const vueVapor = fileURLToPath(
  new URL('./node_modules/vue/dist/vue.runtime-with-vapor.esm-browser.js', import.meta.url),
)

export default defineConfig({
  // Compile `<script setup vapor>` SFCs under `fixtures/` the same way a real Vapor app would.
  plugins: [vue()],
  resolve: {
    alias: [{ find: /^vue$/, replacement: vueVapor }],
    dedupe: ['vue'],
  },
  test: {
    server: {
      deps: { inline: [/vue/] },
    },
    environment: 'jsdom',
    setupFiles: ['./setup.ts'],
    include: ['./integration/**/*.test.ts'],
    reporters: ['default', 'junit', 'json'],
    outputFile: {
      junit: '../reports/vue3vapor.junit.xml',
      json: '../reports/test-stats/vue3vapor.json',
    },
  },
})
