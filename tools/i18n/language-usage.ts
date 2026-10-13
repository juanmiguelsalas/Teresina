/**
 * Which Italian and Spanish lines are the English one.
 *
 * `catalog-completeness.test.ts` enforces the rule — every leaf differs from the
 * English, except the ones `shared-english.ts` names — and it enforces it as a
 * pass or a fail, which is the right shape for a rule and the wrong shape for a
 * map: it cannot say *where* the English is standing in for a translation. This
 * module answers that, per leaf and per language, so the coverage report can put
 * a column per language next to every space and name the offenders one by one
 * instead of reporting that some exist.
 *
 * A "copy" here means exactly what the guard means by it: `it` or `es` holds the
 * same string as `en` at the same path, and the path is not on the agreed list.
 * The list is read from the same file the guard reads, so the report cannot
 * hold a greener opinion than the test — the two are one measurement.
 */
import { en } from '../../src/i18n/translations/en.js'
import { it as itCatalog } from '../../src/i18n/translations/it.js'
import { es } from '../../src/i18n/translations/es.js'
import { SHARED_WITH_ENGLISH } from './shared-english.js'

/** The catalogs that are translations of the English one. */
export type CatalogLanguage = 'it' | 'es'

export const CATALOG_LANGUAGES: readonly CatalogLanguage[] = ['it', 'es']

/** One line that is the English one without an agreement behind it. */
export interface LanguageCopy {
  /** The leaf's dotted path, the same key the guard uses. */
  path: string
  lang: CatalogLanguage
  /** The line itself, so the report can print what was copied rather than a key. */
  value: string
}

export interface LanguageUsage {
  /** Every leaf of the English catalog, as dotted paths. */
  leaves: string[]
  /** The copies: English in Italian or Spanish with nothing agreed about it. */
  copies: LanguageCopy[]
  /** The agreed exceptions that are still doing their job. */
  shared: string[]
  /** Entries on the agreed list that no longer describe a real, shared leaf. */
  stale: string[]
  /** Copy count per language, for a one-line summary. */
  byLanguage: Record<CatalogLanguage, number>
}

/** Every leaf of a catalog as `dotted.path -> line`. */
function leavesOf(
  node: unknown,
  prefix = '',
  out = new Map<string, string>(),
): Map<string, string> {
  if (node !== null && typeof node === 'object') {
    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
      leavesOf(value, prefix ? `${prefix}.${key}` : key, out)
    }

    return out
  }

  out.set(prefix, String(node))
  return out
}

/**
 * The catalogs' comparative reading, leaf by leaf.
 *
 * `stale` is the anti-rot half the guard also checks, reported here so the
 * document and the test agree about what "the agreed list" currently means: an
 * entry whose line has since been translated, or whose leaf is gone, is an
 * agreement nobody needs.
 */
export function languageUsage(): LanguageUsage {
  const catalogs: Record<CatalogLanguage, Map<string, string>> = {
    it: leavesOf(itCatalog),
    es: leavesOf(es),
  }
  const english = leavesOf(en)
  const copies: LanguageCopy[] = []
  const shared = new Set<string>()

  for (const [path, line] of english) {
    for (const lang of CATALOG_LANGUAGES) {
      if (catalogs[lang].get(path) !== line) {
        continue
      }

      if (SHARED_WITH_ENGLISH.has(path)) {
        shared.add(path)
      } else {
        copies.push({ path, lang, value: line })
      }
    }
  }

  const stale = [...SHARED_WITH_ENGLISH].filter((path) => {
    const line = english.get(path)

    return (
      line === undefined || !CATALOG_LANGUAGES.some((lang) => catalogs[lang].get(path) === line)
    )
  })

  return {
    leaves: [...english.keys()],
    copies: copies.sort((a, b) => a.path.localeCompare(b.path) || a.lang.localeCompare(b.lang)),
    shared: [...shared].sort(),
    stale: stale.sort(),
    byLanguage: {
      it: copies.filter((copy) => copy.lang === 'it').length,
      es: copies.filter((copy) => copy.lang === 'es').length,
    },
  }
}
