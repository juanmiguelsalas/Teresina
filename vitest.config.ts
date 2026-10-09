/// <reference types="vitest" />
// Kept separate from vite.config.ts: Vitest 2 bundles its own copy of Vite,
// and mixing the two `defineConfig` types in one file produces a conflict that
// is not worth fighting. The build config and the test config diverge anyway.
import { defineConfig } from 'vitest/config'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    globals: true,
    // The art pipeline is pure Node (sharp, fs). The core is deliberately
    // DOM-free (§13.1), so nothing needs a browser environment yet.
    environment: 'node',
    setupFiles: ['./tests/setup.ts', './tests/setup-dom.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
    // UI tests (hooks, dialogs) need a DOM; everything else stays on node.
    // jsdom only exposes localStorage on a real origin.
    environmentOptions: { jsdom: { url: 'http://localhost' } },
    environmentMatchGlobs: [['tests/**/*.test.tsx', 'jsdom']],
  },
})
