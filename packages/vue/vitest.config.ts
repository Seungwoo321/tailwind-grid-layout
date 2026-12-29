import { defineConfig } from 'vitest/config'
import path from 'path'

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    exclude: ['node_modules/**', 'dist/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      include: ['src/**'],
      exclude: [
        'node_modules/**',
        '**/*.d.ts',
        '**/*.config.*',
        'src/index.ts',
        'dist/**'
      ],
      thresholds: {
        lines: 100,
        branches: 100,
        functions: 100,
        statements: 100
      }
    }
  },
  resolve: {
    alias: {
      '@tailwind-grid-layout/core': path.resolve(__dirname, '../core/src/index.ts')
    }
  }
})
