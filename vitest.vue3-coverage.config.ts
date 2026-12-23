import path from 'node:path'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

const root = fileURLToPath(new URL('.', import.meta.url))

/**
 * Coverage-only: run tests-vue3 cases with vue-layerx → src so hits land on source.
 * Dist/integration gate remains `pnpm test:integration:vue3` (tests-vue3/vitest.config.ts).
 */
export default defineConfig({
  plugins: [
    vue({
      template: {
        compilerOptions: {
          isCustomElement: (tag) => tag.startsWith('motion-'),
        },
      },
    }),
  ],
  resolve: {
    alias: {
      'vue-layerx': path.resolve(root, 'src/index.ts'),
      '@': path.resolve(root, 'src'),
    },
    dedupe: ['vue'],
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests-vue3/setup.ts'],
    include: ['./tests-vue3/integration/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reportsDirectory: './coverage/integration',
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
