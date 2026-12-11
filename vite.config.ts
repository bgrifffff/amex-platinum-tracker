/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    port: 5273,
    // Fail instead of moving to the next port: 5274 is the Plaid bridge, and a second copy of the
    // app landing there sends every /api call to Vite instead of the bridge.
    strictPort: true,
    // Same-origin in the browser, so no CORS and no API base URL in the client.
    proxy: { '/api': { target: 'http://localhost:5274', changeOrigin: true } },
  },
  test: {
    projects: [
      // The logic tests: matching, dates, enrollment and the no-raw-colors check, in Node.
      { extends: true, test: { name: 'unit', include: ['src/**/*.test.ts'] } },
      // Every Storybook story as a test in a real browser: it must render, its play function
      // must pass, and the accessibility add-on checks it.
      {
        extends: true,
        plugins: [storybookTest({ configDir: path.join(import.meta.dirname, '.storybook') })],
        test: {
          name: 'storybook',
          browser: { enabled: true, headless: true, provider: playwright({}), instances: [{ browser: 'chromium' }] },
        },
      },
    ],
  },
})
