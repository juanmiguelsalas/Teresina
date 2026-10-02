/**
 * Vitest environment setup for Node.js test runs.
 * Shims minimal browser globals required by UI/Pixi dependencies under older Node runtimes.
 */
if (typeof globalThis.navigator === 'undefined') {
  Object.defineProperty(globalThis, 'navigator', {
    value: { userAgent: 'node' },
    writable: true,
    configurable: true,
  })
}
