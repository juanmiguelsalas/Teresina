import { useEffect, useState } from 'react'
import { useDensity, useTheme } from './theme.js'
import { Language, useTranslation } from '../i18n/index.js'

/**
 * The night-watch toggle: one button, three states, cycled.
 */
export function ThemeToggle(): JSX.Element {
  const { choice, cycle } = useTheme()
  const { strings } = useTranslation()

  const labels: Record<'auto' | 'night' | 'day', string> = {
    auto: strings.nav.themeAuto,
    night: strings.nav.themeNight,
    day: strings.nav.themeDay,
  }

  return (
    <button type="button" className="theme-toggle" onClick={cycle}>
      {labels[choice]}
    </button>
  )
}

/**
 * Language switch button cycling English -> Italiano -> Español.
 */
export function LanguageToggle(): JSX.Element {
  const { lang, setLanguage, strings } = useTranslation()

  const cycleLang = (): void => {
    if (lang === Language.EN) {
      setLanguage(Language.IT)
      return
    }
    if (lang === Language.IT) {
      setLanguage(Language.ES)
      return
    }
    setLanguage(Language.EN)
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={cycleLang}
      title={strings.nav.langTooltip}
    >
      {strings.nav.languageName}
    </button>
  )
}

/**
 * Dyslexia-friendly toggle with localization.
 */
export function DyslexiaToggle(): JSX.Element {
  const { strings } = useTranslation()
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
      {on ? strings.nav.dyslexiaOn : strings.nav.dyslexiaOff}
    </button>
  )
}

/** Spacing density toggle with localization. */
export function DensityToggle(): JSX.Element {
  const { density, toggle } = useDensity()
  const { strings } = useTranslation()

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-pressed={density === 'compact'}
      onClick={toggle}
    >
      {density === 'compact' ? strings.nav.densityCompact : strings.nav.densityComfortable}
    </button>
  )
}

/** The bar the pages mount: interface settings and language. */
export function SettingsToggles(): JSX.Element {
  return (
    <div className="toggles">
      <LanguageToggle />
      <ThemeToggle />
      <DyslexiaToggle />
      <DensityToggle />
    </div>
  )
}
