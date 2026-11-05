import { defineConfig } from 'vitest/config'

// Kept apart from vite.config.ts: the Cloudflare plugin there would start workerd for tests.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'worker/**/*.test.ts'],
  },
})
