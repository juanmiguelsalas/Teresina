/**
 * Interface preferences persisted to localStorage and applied on <html>.
 */
import { useCallback, useEffect, useState } from 'react'

/** §12.4's density setting (phase 8): comfortable is the lab's default. */
export type DensityChoice = 'comfortable' | 'compact'
export const DENSITY_STORAGE_KEY = 'teresina-density'

/** localStorage with the private-mode escape hatch every setting shares. */
export function readSetting<T extends string>(key: string, allowed: T[], fallback: T): T {
  try {
    const v = localStorage.getItem(key)
    return allowed.includes(v as T) ? (v as T) : fallback
  } catch {
    return fallback
  }
}

export function writeSetting(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Private mode or full storage: the choice lives for this visit only.
  }
}

/**
 * §12.4's density setting. Applied on <html> as [data-density], consumed by
 * the spacing tokens; the stylesheet's compact block does the rest.
 */
export function useDensity(): { density: DensityChoice; toggle: () => void } {
  const [density, setDensity] = useState<DensityChoice>(() =>
    readSetting(DENSITY_STORAGE_KEY, ['comfortable', 'compact'], 'comfortable'),
  )

  useEffect(() => {
    writeSetting(DENSITY_STORAGE_KEY, density)
    if (density === 'compact') {
      document.documentElement.setAttribute('data-density', 'compact')
    } else {
      document.documentElement.removeAttribute('data-density')
    }
  }, [density])

  const toggle = useCallback(() => {
    setDensity((d) => (d === 'comfortable' ? 'compact' : 'comfortable'))
  }, [])

  return { density, toggle }
}
