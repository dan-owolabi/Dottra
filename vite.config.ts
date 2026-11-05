import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { cloudflare } from '@cloudflare/vite-plugin'
import path from 'path'

// Same headers in production: public/_headers
const coopCoepHeaders = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
};

// https://vite.dev/config/  (tests: vitest.config.ts)
export default defineConfig({
  // cloudflare(): runs the API Worker (worker/index.ts, wrangler.jsonc) and a local D1 inside
  // `vite dev`, and builds the Worker alongside the SPA for `wrangler deploy`.
  plugins: [react(), tailwindcss(), cloudflare()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  // ffmpeg.wasm starts its worker from new URL('./worker.js', import.meta.url). Pre-bundling
  // moves the package into .vite/deps, where that file doesn't exist, so MP4 export hung at
  // "Encoding 0%" in dev. ffmpeg.wasm's docs say to exclude both packages.
  optimizeDeps: { exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util'] },
  server: { headers: coopCoepHeaders },
  preview: { headers: coopCoepHeaders },
})
