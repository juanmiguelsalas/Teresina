/**
 * The narrative copy that used to live in core: the tavern's rumors and the
 * squero's register entries, including the two the prologue seeds.
 *
 * Both are produced by code that names catalog keys *by string*, so TypeScript
 * cannot see a key no catalog carries. The failure mode is silent rather than
 * loud: `translate` falls back to English, and only a key missing from every
 * catalog shows up as its own dotted path on screen. So this test resolves the
 * producers' output against each catalog directly — not through the fallback —
 * and walks the whole namespaces as well, which is what makes a translation that
 * disappears from one language fail here even if no producer writes it today.
 */
import { describe, expect, it } from 'vitest'
import { ShipPart, SqueroPaymentMethod, SqueroWorkMode, useGameStore } from '../../src/app/store.js'
import type { EraId, Season, SailDesign } from '../../src/core/types.js'
import { RUMORS_PER_CATEGORY, getDailyRumors } from '../../src/core/tavern/rumors.js'
import { formatWorkshopEntry, getCatalog, Language } from '../../src/i18n/index.js'

const LANGUAGES = [Language.EN, Language.IT, Language.ES] as const
const SEASONS: readonly Season[] = ['spring', 'summer', 'autumn', 'winter']
const ERAS: readonly EraId[] = ['e1', 'e2', 'e3', 'e4']

/**
 * Reads a catalog path without `translate`'s English fallback, which is the
 * whole point: a Spanish key that is missing or empty must read as missing, not
 * as the English line it would otherwise borrow.
 */
function catalogString(lang: Language, path: string): string | undefined {
  let current: unknown = getCatalog(lang)

  for (const part of path.split('.')) {
    if (current === null || typeof current !== 'object') {
      return undefined
    }
    current = (current as Record<string, unknown>)[part]
  }

  return typeof current === 'string' ? current : undefined
}

function expectTranslated(lang: Language, path: string): void {
  const value = catalogString(lang, path)

  expect(value, `${path} is missing from ${lang}`).toBeDefined()
  expect(value?.trim().length, `${path} is empty in ${lang}`).toBeGreaterThan(0)
}

/** Every string leaf of a catalog subtree, with its dotted path. */
function leaves(node: unknown, prefix: string): [path: string, value: string][] {
  if (typeof node === 'string') {
    return [[prefix, node]]
  }

  if (node === null || typeof node !== 'object') {
    return []
  }

  return Object.entries(node as Record<string, unknown>).flatMap(([key, value]) =>
    leaves(value, prefix ? `${prefix}.${key}` : key),
  )
}

describe('tavern rumors read from the catalog', () => {
  it('deals only rumors whose text exists in every language', () => {
    for (const season of SEASONS) {
      for (const era of ERAS) {
        const rumors = getDailyRumors(season, era)
        expect(rumors).toHaveLength(3)

        for (const rumor of rumors) {
          // The id is the text's, so unlocking one rumor cannot unlock another.
          expect(rumor.textKey).toBe(`osteria.rumors.${rumor.id}`)

          for (const lang of LANGUAGES) {
            expectTranslated(lang, rumor.textKey)
          }
        }
      }
    }
  })

  it('keeps every rumor translated, including the ones today does not deal', () => {
    for (const lang of LANGUAGES) {
      for (const category of ['weather', 'swarm', 'market']) {
        for (let i = 0; i < RUMORS_PER_CATEGORY; i++) {
          expectTranslated(lang, `osteria.rumors.${category}_${i}`)
        }
      }
    }
  })
})

describe('squero register entries read from the catalog', () => {
  /** Every line the store can write, driven through the store itself. */
  const DRIVEN_KEYS = [
    'squero.workshop.prologue1952',
    'squero.workshop.prologue1948',
    'squero.workshop.ordinaryRepair',
    'squero.workshop.repair',
    'squero.workshop.repairOnCredit',
    'squero.workshop.replace',
    'squero.workshop.repaint',
    'squero.workshop.installEngine',
  ]

  const SAIL: SailDesign = {
    baseColor: 'ochre',
    pattern: 'bands_2',
    patternColor: 'brick_red',
    symbol: 'anchor',
    symbolColor: 'pitch_black',
    symbolPosition: 'center',
  }

  it('writes prose-free entries and renders each one in all three languages', () => {
    // Era II with cash and worn gear, so every action below lands. A guard that
    // stopped one of them would otherwise weaken this test in silence.
    useGameStore.getState().initGame('narrative-register', 'e2')
    const game = useGameStore.getState().game
    useGameStore.setState({
      game: {
        ...game,
        cash: 5000,
        boat: {
          ...game.boat,
          condition: { ...game.boat.condition, hull: 60, sails: 60, rigging: 60, gear: 60 },
        },
      },
    })

    expect(useGameStore.getState().repairPart(ShipPart.Hull, 12)).toBe(true)
    expect(
      useGameStore.getState().applySqueroWork({
        component: 'sails',
        mode: SqueroWorkMode.Traditional,
        payment: SqueroPaymentMethod.Cash,
      }).success,
    ).toBe(true)
    expect(
      useGameStore.getState().applySqueroWork({
        component: 'rigging',
        mode: SqueroWorkMode.Quick,
        payment: SqueroPaymentMethod.Credit,
      }).success,
    ).toBe(true)

    // Past the floor the yard replaces rather than mends, which is its own line.
    const worn = useGameStore.getState().game
    useGameStore.setState({
      game: { ...worn, boat: { ...worn.boat, condition: { ...worn.boat.condition, gear: 10 } } },
    })
    expect(
      useGameStore.getState().applySqueroWork({
        component: 'gear',
        mode: SqueroWorkMode.Traditional,
        payment: SqueroPaymentMethod.Cash,
      }).success,
    ).toBe(true)

    useGameStore.getState().updateSailDesign(SAIL, 8)
    expect(useGameStore.getState().installBoatEngine(SqueroWorkMode.Traditional).success).toBe(true)

    const register = useGameStore.getState().game.workshopLog
    const written = register.map((entry) => entry.textKey)

    for (const key of DRIVEN_KEYS) {
      expect(written, `${key} was never written`).toContain(key)
    }

    for (const entry of register) {
      // Nothing the store writes is prose any more: a keyed line, no legacy block.
      expect(entry.legacy, entry.id).toBeUndefined()
      expect(entry.textKey, entry.id).toBeDefined()
      expect(entry.placeKey, entry.id).toBeDefined()

      for (const lang of LANGUAGES) {
        expectTranslated(lang, entry.textKey!)
        expectTranslated(lang, entry.placeKey!)

        const line = formatWorkshopEntry(lang, entry)
        expect(line.text.length, `${entry.id} line in ${lang}`).toBeGreaterThan(0)
        expect(line.place.length, `${entry.id} yard in ${lang}`).toBeGreaterThan(0)
        expect(line.date.length, `${entry.id} date in ${lang}`).toBeGreaterThan(0)
        // Every placeholder the key declares was filled from the entry's params.
        expect(line.text, `${entry.id} in ${lang}`).not.toContain('%{')
      }
    }
  })

  it('keeps every register line and yard translated, even ones no action writes', () => {
    for (const lang of LANGUAGES) {
      for (const [path, value] of leaves(getCatalog(lang).squero.workshop, 'squero.workshop')) {
        expect(value.trim().length, `${path} is empty in ${lang}`).toBeGreaterThan(0)
      }

      for (const [path, value] of leaves(getCatalog(lang).squero.yards, 'squero.yards')) {
        expect(value.trim().length, `${path} is empty in ${lang}`).toBeGreaterThan(0)
      }
    }
  })

  it('renders an entry a pre-v3 save kept as prose, in the language it was written in', () => {
    // `legacy` is history, not a translation miss: it must survive as it stands
    // rather than resolve to an empty line or its own key path.
    const line = formatWorkshopEntry(Language.ES, {
      id: 'legacy',
      legacy: {
        date: 'Ottobre 1952',
        place: 'Squero Bellaria',
        text: 'Ispezione periodica: calafatura a caldo.',
      },
    })

    expect(line).toEqual({
      date: 'Ottobre 1952',
      place: 'Squero Bellaria',
      text: 'Ispezione periodica: calafatura a caldo.',
    })
  })
})
