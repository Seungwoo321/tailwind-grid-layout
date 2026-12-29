import { defineConfig } from 'vitest/config'
import angular from '@analogjs/vite-plugin-angular'
import path from 'path'

export default defineConfig({
  plugins: [angular({ tsconfig: path.resolve(__dirname, 'tsconfig.spec.json') })],
  resolve: {
    alias: {
      '@tailwind-grid-layout/core': path.resolve(__dirname, '../core/src/index.ts')
    }
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['src/__tests__/setup.ts'],
    include: ['src/**/*.test.ts'],
    pool: 'threads',
    poolOptions: { threads: { singleThread: true } },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      include: ['src/lib/**'],
      exclude: ['dist/**'],
      thresholds: {
        lines: 100,
        branches: 100,
        functions: 100,
        statements: 100
      }
    }
  }
})
