/**
 * The night watch (phase 2 of docs/UI_MODERNIZATION_PLAN.md): theme choice
 * for the interface.
 *
 * Three states, cycled by ThemeToggle: `auto` follows the OS
 * (`prefers-color-scheme`), `night` and `day` pin it. The choice persists to
 * localStorage under the one key the inline bootstrap in index.html and
 * styleguide.html reads before first paint — so this hook never applies
 * anything the bootstrap has not already applied; it only keeps it true
 * afterwards. The theme is applied on <html> ([data-theme='night']) and the
 * stylesheet does the rest: components consume tokens, tokens flip by
 * attribute, and no component knows a theme exists.
 */
import { useCallback, useEffect, useState } from 'react'

export type ThemeChoice = 'auto' | 'night' | 'day'

export const THEME_STORAGE_KEY = 'teresina-theme'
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

function readStored(): ThemeChoice {
  return readSetting(THEME_STORAGE_KEY, ['night', 'day', 'auto'], 'night')
}

/** The watch the sky is actually standing: resolves `auto` against the OS. */
function resolveTheme(choice: ThemeChoice, dark: boolean): 'night' | 'day' {
  if (choice !== 'auto') return choice
  return dark ? 'night' : 'day'
}

/**
 * Set or clear the attribute. Clearing matters: light is the stylesheet's
 * default, and a stale data-theme from a previous visit would pin the page
 * dark against a `day` choice.
 */
function applyTheme(choice: ThemeChoice, dark: boolean): void {
  const resolved = resolveTheme(choice, dark)
  if (resolved === 'night') {
    document.documentElement.setAttribute('data-theme', 'night')
  } else {
    document.documentElement.removeAttribute('data-theme')
  }
}

export function useTheme(): { choice: ThemeChoice; cycle: () => void } {
  const [choice, setChoice] = useState<ThemeChoice>(readStored)

  useEffect(() => {
    writeSetting(THEME_STORAGE_KEY, choice)
    applyTheme(choice, window.matchMedia('(prefers-color-scheme: dark)').matches)
  }, [choice])

  useEffect(() => {
    const sky = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent) => applyTheme(choice, e.matches)
    sky.addEventListener('change', onChange)
    return () => sky.removeEventListener('change', onChange)
  }, [choice])

  const cycle = useCallback(() => {
    setChoice((c) => (c === 'auto' ? 'night' : c === 'night' ? 'day' : 'auto'))
  }, [])

  return { choice, cycle }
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
