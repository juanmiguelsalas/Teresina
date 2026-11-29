/**
 * Storage driver implementations (§13.8).
 *
 * Implements LocalStorageDriver with in-memory fallback for headless/SSR testing.
 */

import type { StorageDriver } from './types.js'

export class LocalStorageDriver implements StorageDriver {
  private readonly memoryStore = new Map<string, string>()

  private isLocalStorageAvailable(): boolean {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false
    }

    try {
      const testKey = '__storage_test__'
      window.localStorage.setItem(testKey, testKey)
      window.localStorage.removeItem(testKey)
      return true
    } catch {
      return false
    }
  }

  getItem(key: string): string | null {
    if (this.isLocalStorageAvailable()) {
      return window.localStorage.getItem(key)
    }

    return this.memoryStore.get(key) ?? null
  }

  setItem(key: string, value: string): void {
    if (this.isLocalStorageAvailable()) {
      try {
        window.localStorage.setItem(key, value)
        return
      } catch {
        // Quota exceeded: fallback to memory cache.
        this.memoryStore.set(key, value)
        return
      }
    }

    this.memoryStore.set(key, value)
  }

  removeItem(key: string): void {
    if (this.isLocalStorageAvailable()) {
      window.localStorage.removeItem(key)
    }

    this.memoryStore.delete(key)
  }

  listKeys(prefix: string): string[] {
    const matchedKeys: string[] = []

    if (this.isLocalStorageAvailable()) {
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i)
        if (key && key.startsWith(prefix)) {
          matchedKeys.push(key)
        }
      }
      return matchedKeys
    }

    for (const key of this.memoryStore.keys()) {
      if (key.startsWith(prefix)) {
        matchedKeys.push(key)
      }
    }

    return matchedKeys
  }

  /** Clears the in-memory fallback store (for testing/SSR cleanup). */
  clearMemoryStore(): void {
    this.memoryStore.clear()
  }
}

export const defaultStorageDriver = new LocalStorageDriver()
