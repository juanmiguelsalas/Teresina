/**
 * Localization runtime and accessors.
 *
 * Provides typed translation catalogs and reactive UI hooks.
 */

import { useEffect } from 'react'
import { en } from './translations/en.js'
import { it } from './translations/it.js'
import { es } from './translations/es.js'
import { Language, type ActionOutcome, type Catalog, type TranslationDictionary } from './types.js'
import { useGameStore } from '../app/store.js'
import type { EmittedEvent, LogEntry, WorkshopEntry } from '../core/types.js'

export { Language, type ActionOutcome, type Catalog, type TranslationDictionary }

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
 *
 * Placeholders are written `%{key}` in the catalogs (the `{key}` form was
 * retired so a brace can never appear as a literal brace in authored text once
 * a param happens to share its name). The runtime and the catalogs must use
 * the same scheme.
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
    text = text.replaceAll(`%{${key}}`, String(value))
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

/**
 * Keeps <html lang> in step with the active language (screen readers,
 * hyphenation, translation prompts).
 */
export function useDocumentLang(): void {
  const lang = useGameStore((s) => s.language)

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])
}

/**
 * `params` with the work-mode token resolved to the catalog's word for it.
 *
 * The store hands over the token (`traditional`, `quick`) rather than prose,
 * because the same token reaches a result line and a register entry and only
 * the catalog knows what either of them should say.
 */
function withModeWord(
  lang: Language,
  params?: Record<string, string | number>,
): Record<string, string | number> | undefined {
  const mode = params?.mode

  if (mode !== 'traditional' && mode !== 'quick') {
    return params
  }

  return { ...params, mode: getCatalog(lang).squero.workModes[mode] }
}

/**
 * Renders one squero register entry in `lang`.
 *
 * The register stores keys, not prose, so the date label and the yard name are
 * rebuilt here every time it is drawn. An entry saved before v3 carries its
 * rendered line in `legacy` and is returned as it stands: rewriting history is
 * worse than showing it in the language it was written in.
 */
export function formatWorkshopEntry(
  lang: Language,
  entry: WorkshopEntry,
): { date: string; place: string; text: string } {
  if (entry.legacy) {
    return entry.legacy
  }

  const cat = getCatalog(lang)
  const season = entry.season ? cat.common.seasons[entry.season] : ''
  const date = entry.season && entry.year !== undefined ? `${season} ${entry.year}` : ''

  return {
    date,
    place: entry.placeKey ? translate(lang, entry.placeKey) : '',
    text: entry.textKey ? translate(lang, entry.textKey, withModeWord(lang, entry.params)) : '',
  }
}

/**
 * Renders one chronicle entry in `lang`.
 *
 * A reflection the player typed is their own prose and is returned as it
 * stands: translating a note meant for one skipper's hand would be rewriting
 * it. Everything the game itself writes carries a `templateKey` and is
 * resolved through the catalog, so the same memory reads in the active
 * language instead of the one it was written in.
 *
 * The date is rebuilt here for the same reason the register's is: a saved
 * entry stores the play date, and only the catalog knows how to say it.
 */
export function formatLogEntry(lang: Language, entry: LogEntry): string {
  const reflection = entry.vars?.text

  if (typeof reflection === 'string') {
    return reflection
  }

  const cat = getCatalog(lang)
  const template =
    cat.logbook.templates[entry.templateKey] ??
    getCatalog(Language.EN).logbook.templates[entry.templateKey] ??
    entry.templateKey

  const season = cat.common.seasons[entry.date.season] ?? entry.date.season
  const params: Record<string, string | number> = {
    date:
      (entry.vars?.date as string | undefined) ?? `${season} ${entry.date.day}, ${entry.date.year}`,
    ...entry.vars,
  }

  return Object.entries(params).reduce(
    (text, [key, value]) => text.replaceAll(`%{${key}}`, String(value)),
    template,
  )
}

/**
 * Renders the result of a store action in `lang`.
 *
 * The store names the line by key and hands over its parameters rather than a
 * sentence, so the line the player reads follows the active language. What it
 * passes is a token (`traditional`, `quick`) wherever a value is one of the
 * game's own words: the word belongs to the catalog, not to the caller.
 */
export function formatOutcome(lang: Language, outcome: ActionOutcome): string {
  return translate(lang, outcome.messageKey, withModeWord(lang, outcome.params))
}

/**
 * Resolves a species localized name with EN fallback.
 */
export function getSpeciesName(lang: Language, id: string): string {
  const cat = getCatalog(lang)
  const entry = cat.species[id]
  if (entry?.name) {
    return entry.name
  }

  const enEntry = CATALOGS[Language.EN].species[id]
  if (enEntry?.name) {
    return enEntry.name
  }

  return id
}

/**
 * Resolves a weather card description with EN fallback.
 */
export function getWeatherText(lang: Language, cardId: string, fallback?: string): string {
  const cat = getCatalog(lang)
  const text = cat.weather[cardId]
  if (text) {
    return text
  }

  const enText = CATALOGS[Language.EN].weather[cardId]
  if (enText) {
    return enText
  }

  return fallback ?? cardId
}

/**
 * Resolves localized fleet signal text based on §5.6.3 ratio.
 */
export function getFleetSignal(lang: Language, ratio: number): string {
  const cat = getCatalog(lang)
  const signals = cat.dawn.fleetSignals

  if (ratio >= 0.8) {
    return signals.canalSails
  }

  if (ratio >= 0.5) {
    return signals.mostOut
  }

  if (ratio >= 0.2) {
    return signals.boldOnly
  }

  return signals.oldMenOsteria
}

/**
 * Formats a game date idiomatically per language.
 */
export function formatDate(lang: Language, season: string, day: number, year: number): string {
  const cat = getCatalog(lang)
  const sName = cat.common.seasons[season as keyof typeof cat.common.seasons] ?? season

  if (lang === Language.ES) {
    return `${cat.common.day} ${day} de ${sName}, ${year}`
  }

  if (lang === Language.IT) {
    return `${cat.common.day} ${day} di ${sName}, ${year}`
  }

  return `${sName} ${cat.common.day} ${day}, ${year}`
}

/**
 * Formats an emitted sortie event into localized ticker text.
 * e.g. TRAVEL ('out', 1) -> "Navegación rumbo a caladero (1 bloque)"
 */
export function formatLogEvent(lang: Language, event: EmittedEvent): string {
  const cat = getCatalog(lang)
  const ev = cat.sea.events

  switch (event.type) {
    case 'TRAVEL': {
      const label = event.direction === 'out' ? ev.travelOut : ev.travelBack
      return `${label} (${event.blocks} ${cat.common.block})`
    }

    case 'CARD_REVEALED': {
      const cardName = getWeatherText(lang, event.cardId, event.cardId)
      return `${ev.cardRevealed}: ${cardName}`
    }

    case 'HAUL_DRAWN': {
      return `${ev.haulDrawn} (${event.cards.length} ${cat.common.crates})`
    }

    case 'TENSION_CHANGED': {
      const sign = event.delta >= 0 ? '+' : ''
      return `${ev.tensionChanged}: ${event.tension} (${sign}${event.delta})`
    }

    case 'STORM': {
      return `${ev.storm}: -${event.damage}`
    }

    case 'COMPONENT_DAMAGED': {
      const part = cat.logbook.boat[event.component] ?? event.component
      return `${ev.componentDamaged}: ${part} -${event.amount}`
    }

    case 'GEAR_WORN': {
      return `${ev.gearWorn}: ${event.gear}`
    }

    case 'LEAK': {
      return `${ev.leak} (-${event.stamina} ${cat.common.stamina})`
    }

    case 'SCAR_CREATED': {
      return ev.scarCreated
    }

    case 'ARRIVED': {
      return `${ev.arrived} (${event.crates} ${cat.common.crates})`
    }

    case 'HOLD_FULL': {
      return `${ev.holdFull} (${event.capacity} ${cat.common.crates})`
    }

    case 'NIGHT_AT_SEA': {
      return ev.nightAtSea
    }

    case 'FORCED_RETURN': {
      return ev.forcedReturn
    }

    case 'BOAT_SUNK': {
      return ev.boatSunk
    }

    case 'BANK_SHIFT': {
      const sign = event.delta > 0 ? '+' : ''
      return `${ev.bankShift}: ${event.group} (${sign}${event.delta})`
    }

    case 'SIEVE_CHOSEN': {
      return `${ev.sieveChosen}: ${event.choice} (${event.sacks} ${cat.common.crates})`
    }

    case 'HAUL_ABORTED': {
      return ev.haulAborted
    }

    case 'CARD_DISCARDED': {
      return ev.cardDiscarded
    }

    case 'CARD_KEPT': {
      return ev.cardKept
    }

    case 'CARD_RELEASED': {
      return ev.cardReleased
    }

    case 'ENGINE_FAILED': {
      return ev.engineFailed
    }

    case 'FUEL_SPENT': {
      return `${ev.fuelSpent} (${event.fuel} L)`
    }

    case 'ESCORT_SAILING': {
      return ev.escortSailing
    }

    case 'EVENT_FIRED': {
      return ev.eventFired
    }

    case 'SAIL_TRIMMED': {
      const trimName = cat.sea.trims[event.trim] ?? event.trim
      const headName = cat.sea.headings[event.heading] ?? event.heading
      return `${ev.sailTrimmed}: ${trimName} · ${headName}`
    }

    default: {
      return (event as { type: string }).type
    }
  }
}
