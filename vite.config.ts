import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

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
})
