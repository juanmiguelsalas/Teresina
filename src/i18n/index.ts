/**
 * Localization runtime and accessors.
 *
 * Provides typed translation catalogs and reactive UI hooks.
 */

import { en } from './translations/en.js'
import { it } from './translations/it.js'
import { es } from './translations/es.js'
import { Language, type TranslationDictionary } from './types.js'
import { useGameStore } from '../app/store.js'

export { Language, type TranslationDictionary }

const CATALOGS: Record<Language, TranslationDictionary> = {
  [Language.EN]: en,
  [Language.IT]: it,
  [Language.ES]: es,
}

/**
 * Returns the dictionary for the requested language with English fallback.
 */
export function getCatalog(lang: Language): TranslationDictionary {
  return CATALOGS[lang] ?? CATALOGS[Language.EN]
}

/**
 * Resolves a dot-notated string key path within a catalog.
 */
function resolvePath(catalog: TranslationDictionary, path: string): string | null {
  const parts = path.split('.')
  let current: unknown = catalog

  for (const part of parts) {
    if (current === null || typeof current !== 'object') {
      return null
    }
    current = (current as Record<string, unknown>)[part]
  }

  return typeof current === 'string' ? current : null
}

/**
 * Translates a key path using the active language, with interpolation.
 */
export function translate(
  lang: Language,
  path: string,
  params?: Record<string, string | number>,
): string {
  const catalog = getCatalog(lang)
  let text = resolvePath(catalog, path)

  if (text === null) {
    const fallback = getCatalog(Language.EN)
    text = resolvePath(fallback, path) ?? path
  }

  if (!params) {
    return text
  }

  for (const [key, value] of Object.entries(params)) {
    text = text.replaceAll(`{${key}}`, String(value))
  }

  return text
}

/**
 * React hook subscribing to store language and providing translation helpers.
 */
export function useTranslation(): {
  lang: Language
  setLanguage: (lang: Language) => void
  t: (path: string, params?: Record<string, string | number>) => string
  strings: TranslationDictionary
} {
  const lang = useGameStore((s) => s.language)
  const setLanguage = useGameStore((s) => s.setLanguage)
  const strings = getCatalog(lang)

  const t = (path: string, params?: Record<string, string | number>): string => {
    return translate(lang, path, params)
  }

  return { lang, setLanguage, t, strings }
}
