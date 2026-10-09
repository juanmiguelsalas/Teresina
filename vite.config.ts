import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2022',
    // The guide sets a 5 MB initial budget (§13.11). PixiJS is loaded per-era
    // as a dynamic import from the scene component, never eagerly here.
    chunkSizeWarningLimit: 2048,
  },
})
