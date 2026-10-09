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

/** Stored as '1'/'0', the format earlier versions wrote. */
export enum DyslexiaChoice {
  On = '1',
  Off = '0',
}
export const DYSLEXIA_STORAGE_KEY = 'teresina-dyslexia'
const DYSLEXIA_ATTRIBUTE = 'data-dyslexia'

/**
 * Reading-aid setting. Applied on <html> as [data-dyslexia]; the stylesheet
 * adds spacing. Restored from storage on mount, like useDensity.
 */
export function useDyslexia(): { on: boolean; toggle: () => void } {
  const [choice, setChoice] = useState<DyslexiaChoice>(() =>
    readSetting(DYSLEXIA_STORAGE_KEY, [DyslexiaChoice.On, DyslexiaChoice.Off], DyslexiaChoice.Off),
  )

  useEffect(() => {
    writeSetting(DYSLEXIA_STORAGE_KEY, choice)
    if (choice === DyslexiaChoice.On) {
      document.documentElement.setAttribute(DYSLEXIA_ATTRIBUTE, '')
    } else {
      document.documentElement.removeAttribute(DYSLEXIA_ATTRIBUTE)
    }
  }, [choice])

  const toggle = useCallback(() => {
    setChoice((c) => (c === DyslexiaChoice.On ? DyslexiaChoice.Off : DyslexiaChoice.On))
  }, [])

  return { on: choice === DyslexiaChoice.On, toggle }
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
