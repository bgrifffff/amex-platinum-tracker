import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    port: 5273,
    // Same-origin in the browser, so no CORS and no API base URL in the client.
    proxy: { '/api': { target: 'http://localhost:5274', changeOrigin: true } },
  },
})
