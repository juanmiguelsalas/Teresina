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
    // Two entries: the game at `/` (index.html) and the UI review surface at
    // `/styleguide.html` (phase 0 of docs/UI_MODERNIZATION_PLAN.md). The
    // styleguide renders the real panels on a fixture day, so restyling has
    // somewhere to be seen before it is allowed near the game.
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        styleguide: fileURLToPath(new URL('./styleguide.html', import.meta.url)),
      },
    },
  },
})
