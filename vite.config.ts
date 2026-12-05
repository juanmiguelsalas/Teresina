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
    // The guide sets a 5 MB initial budget (§13.11). The build bundles
    // React and Three.js for the Cartapesta 3D diorama, so this warning sits
    // well above the real payload.
    chunkSizeWarningLimit: 2048,
  },
})
