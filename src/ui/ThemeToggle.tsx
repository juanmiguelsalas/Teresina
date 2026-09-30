import { useEffect, useState } from 'react'
import { useDensity, useTheme } from './theme.js'

/**
 * The night-watch toggle: one button, three states, cycled.
 *
 * Quieter than the action pills by design (see `.theme-toggle` in
 * styles.css) — a watch changes, it is not a step the boat takes. The label
 * names the state rather than the action, so the button reads the same before
 * and after the click that put it there.
 */
const LABEL: Record<'auto' | 'night' | 'day', string> = {
  auto: 'watch — follow the sky',
  night: 'watch — night',
  day: 'watch — day',
}

export function ThemeToggle(): JSX.Element {
  const { choice, cycle } = useTheme()
  return (
    <button type="button" className="theme-toggle" onClick={cycle}>
      {LABEL[choice]}
    </button>
  )
}

/**
 * §12.4's dyslexia-friendly option, as a real toggle (phase 8): Kalam — the
 * interface's handwriting voice — steps aside for the body face. Persisted
 * like the watch; the stylesheet's [data-dyslexia] token override does the
 * rest, so no component knows it exists.
 */
export function DyslexiaToggle(): JSX.Element {
  const [on, setOn] = useState<boolean>(() => {
    try {
      return document.documentElement.hasAttribute('data-dyslexia')
    } catch {
      return false
    }
  })

  useEffect(() => {
    if (on) {
      document.documentElement.setAttribute('data-dyslexia', '')
    } else {
      document.documentElement.removeAttribute('data-dyslexia')
    }
    try {
      localStorage.setItem('teresina-dyslexia', on ? '1' : '0')
    } catch {
      // Private mode: this visit only.
    }
  }, [on])

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-pressed={on}
      onClick={() => setOn((v) => !v)}
    >
      dyslexia-friendly text {on ? 'on' : 'off'}
    </button>
  )
}

/** §12.4-adjacent: comfortable or compact spacing for long lab sessions. */
export function DensityToggle(): JSX.Element {
  const { density, toggle } = useDensity()
  return (
    <button
      type="button"
      className="theme-toggle"
      aria-pressed={density === 'compact'}
      onClick={toggle}
    >
      density — {density}
    </button>
  )
}

/** The bar the pages mount: the three interface settings, in one place. */
export function SettingsToggles(): JSX.Element {
  return (
    <div className="toggles">
      <ThemeToggle />
      <DyslexiaToggle />
      <DensityToggle />
    </div>
  )
}
