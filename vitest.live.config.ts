import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vitest/config'

// Authenticated live-backend QA. Deliberately excluded from `npm test`.
export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['qa/**/*.spec.ts'],
    setupFiles: ['./qa/setup.ts'],
    fileParallelism: false,
    testTimeout: 120_000,
    hookTimeout: 180_000,
    reporters: ['verbose'],
  },
})
