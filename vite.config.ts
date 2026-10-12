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
    // The guide sets a 5 MB initial budget (§13.11). The build is plain
    // HTML/CSS/React: illustrations are served as static WebP plates and no
    // canvas runtime ships, so this warning sits well above the real payload.
    chunkSizeWarningLimit: 2048,
  },
})
