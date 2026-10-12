/**
 * Direct catalog reads for the localization guards.
 *
 * `translate` falls back to English when a key is missing, which is right for
 * the game and wrong for a test: a Spanish line that was deleted or emptied
 * would read as a translated one. These helpers read the catalog itself, so
 * "the translation is gone" is what gets asserted.
 */
import { getCatalog } from '../../src/i18n/index.js'
import type { Language } from '../../src/i18n/index.js'

/** The value at `path`, or `undefined` if it is missing or not a string. */
export function catalogString(lang: Language, path: string): string | undefined {
  let current: unknown = getCatalog(lang)

  for (const part of path.split('.')) {
    if (current === null || typeof current !== 'object') {
      return undefined
    }
    current = (current as Record<string, unknown>)[part]
  }

  return typeof current === 'string' ? current : undefined
}

/** The same read, throwing with the path when a catalog does not carry it. */
export function requiredCatalogString(lang: Language, path: string): string {
  const value = catalogString(lang, path)

  if (value === undefined) {
    throw new Error(`${path} is missing from ${lang}`)
  }

  return value
}

/** Every string leaf of a catalog subtree, with its dotted path. */
export function catalogLeaves(node: unknown, prefix: string): [path: string, value: string][] {
  if (typeof node === 'string') {
    return [[prefix, node]]
  }

  if (node === null || typeof node !== 'object') {
    return []
  }

  return Object.entries(node as Record<string, unknown>).flatMap(([key, value]) =>
    catalogLeaves(value, prefix ? `${prefix}.${key}` : key),
  )
}
