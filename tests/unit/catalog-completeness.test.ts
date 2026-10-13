/**
 * The global catalog guard: every leaf, in every space, in every language.
 *
 * The per-screen guards (`i18n-screens`, `narrative-localization`, the store
 * results) each walk the namespace they own. This one walks *all* of them — the
 * whole `TranslationDictionary`, space by space, leaf by leaf — because the
 * failure the project keeps meeting is a namespace left half-done: a key added
 * to one catalog and forgotten in the others, a line emptied during an edit, or
 * a block copied from the English and never translated. Each of those is silent
 * at runtime, since `translate` falls back to English and a missing Spanish line
 * reads as a working one.
 *
 * Three things are checked for all ~1200 leaves:
 *
 * 1. **Present** — the three catalogs have exactly the same paths. A key the
 *    English carries and another does not is the shape a forgotten namespace
 *    takes.
 * 2. **Not empty** — no leaf is blank or whitespace, which is what an edit that
 *    clears one language's line leaves behind.
 * 3. **Distinct** — Italian and Spanish must each differ from the English,
 *    except where the catalogs legitimately coincide (`SHARED_WITH_ENGLISH`,
 *    [shared-english.ts](../../tools/i18n/shared-english.ts): proper names,
 *    registry codes, placeholder-only formats, and the Italian loanwords the
 *    English deliberately keeps). Two languages sharing a whole line is the
 *    signature of a block copied from the English.
 *
 * The allowlist cannot rot silently: every path on it must be a real leaf, and
 * must still be a line where English coincides with at least one other language.
 * It lives in `tools/` because the coverage report reads it too, counting per
 * space how much copy is English by agreement and where a copy would be a leak.
 */
import { describe, expect, it } from 'vitest'
import { SHARED_WITH_ENGLISH } from '../../tools/i18n/shared-english.js'
import { en } from '../../src/i18n/translations/en.js'
import { it as itCatalog } from '../../src/i18n/translations/it.js'
import { es } from '../../src/i18n/translations/es.js'

const CATALOGS = { en, it: itCatalog, es } as const
const LANGS = ['en', 'it', 'es'] as const
type Lang = (typeof LANGS)[number]

/** Every leaf of a catalog as `dotted.path -> value`. */
function flatten(node: unknown, prefix: string, out: Map<string, unknown>): Map<string, unknown> {
  if (node !== null && typeof node === 'object') {
    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
      flatten(value, prefix ? `${prefix}.${key}` : key, out)
    }

    return out
  }

  out.set(prefix, node)
  return out
}

const LEAVES = Object.fromEntries(
  LANGS.map((lang) => [lang, flatten(CATALOGS[lang], '', new Map())]),
) as Record<Lang, Map<string, unknown>>

const EN_PATHS = [...LEAVES.en.keys()].sort()

const value = (lang: Lang, path: string): unknown => LEAVES[lang].get(path)

describe('the three catalogs carry the same leaves', () => {
  it('has an English path for every Italian and Spanish one, and the reverse', () => {
    for (const lang of ['it', 'es'] as const) {
      const paths = [...LEAVES[lang].keys()].sort()
      const missingFromLang = EN_PATHS.filter((path) => !LEAVES[lang].has(path))
      const extraInLang = paths.filter((path) => !LEAVES.en.has(path))

      expect(missingFromLang, `${lang} is missing these English keys`).toEqual([])
      expect(extraInLang, `${lang} carries keys English does not`).toEqual([])
      expect(paths.length, `${lang} leaf count`).toBe(EN_PATHS.length)
    }
  })
})

describe('no leaf is empty', () => {
  it('gives every leaf a non-blank string in every language', () => {
    for (const lang of LANGS) {
      for (const [path, leaf] of LEAVES[lang]) {
        expect(typeof leaf, `${path} in ${lang} is not a string`).toBe('string')
        expect((leaf as string).trim().length, `${path} is empty in ${lang}`).toBeGreaterThan(0)
      }
    }
  })
})

describe('no leaf is English in another language', () => {
  it('reads every untranslated-looking leaf differently in Italian and Spanish', () => {
    const copied: string[] = []

    for (const [path, english] of LEAVES.en) {
      if (SHARED_WITH_ENGLISH.has(path)) {
        continue
      }

      for (const lang of ['it', 'es'] as const) {
        if (value(lang, path) === english) {
          copied.push(`${path} is the English line in ${lang}: "${String(english)}"`)
        }
      }
    }

    expect(copied, 'a catalog copies the English instead of translating it').toEqual([])
  })

  it('names only real leaves, each still shared with English', () => {
    for (const path of SHARED_WITH_ENGLISH) {
      expect(LEAVES.en.has(path), `${path} is on the allowlist but is not a catalog leaf`).toBe(
        true,
      )
    }

    // A line that has since been translated must leave the allowlist, or the
    // list would quietly excuse a leaf the guard should be checking.
    const noLongerShared = [...SHARED_WITH_ENGLISH].filter((path) => {
      const english = value('en', path)

      return value('it', path) !== english && value('es', path) !== english
    })

    expect(
      noLongerShared,
      'these allowlisted leaves no longer share the English and should be pruned',
    ).toEqual([])
  })
})
