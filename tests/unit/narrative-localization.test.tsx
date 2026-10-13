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
import { renderToString } from 'react-dom/server'
import { ShipPart, SqueroPaymentMethod, SqueroWorkMode, useGameStore } from '../../src/app/store.js'
import type { EraId, LogEntry, Season, SailDesign } from '../../src/core/types.js'
import { RUMORS_PER_CATEGORY, getDailyRumors } from '../../src/core/tavern/rumors.js'
import { ERA2 } from '../../src/core/balance.js'
import { collectToninoLoan, type ToninoLoanTally } from '../../src/core/campaign/campaign.js'
import { capFleetReputation } from '../../src/core/campaign/handover.js'
import { formatLogEntry, formatWorkshopEntry, getCatalog, Language } from '../../src/i18n/index.js'
import { LogbookScreen, LogbookTab } from '../../src/ui/screens/LogbookScreen.js'
import logbookData from '../../content/rules/logbook.json' with { type: 'json' }
import { makeState } from '../helpers/state.js'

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

/**
 * The chronicle's own prose is keyed by `templateKey` and lives in
 * `logbook.templates`, but a `templateKey` is a flat string full of dots
 * (`log.bepi.sortie.good`), so it cannot be read through the dotted-path
 * helper above. This reads the map directly.
 */
function logTemplate(lang: Language, key: string): string | undefined {
  return getCatalog(lang).logbook.templates[key]
}

/**
 * `log.event.generic` is the envelope a player reflection is wrapped in — it is
 * `%{date}. %{text}` and nothing else — so it has no authored word to translate
 * and is the one template allowed to read the same in every language. Every
 * other key must differ across languages, or it is a copy and not a translation.
 */
const SAME_BY_DESIGN = new Set(['log.event.generic'])

/**
 * The chronicle entries the game itself writes, produced through the real
 * code rather than hand-built, so a producer that goes back to writing prose
 * (or to a key no catalog carries) fails here.
 *
 * Four writers between them cover the three families in the scope: a note paid
 * off early (the ledger), a reflection the player typed (prose, not a key),
 * Tonino's loan settled both ways (a prologue-era event), and the fleet
 * finally calling Nina captain (the handover's key memory).
 */
function driveChronicleProducers(): LogEntry[] {
  const written: LogEntry[] = []

  useGameStore.getState().initGame('narrative-chronicle', 'e1')
  const note = useGameStore.getState().game.notes[0]!
  useGameStore.setState({
    game: { ...useGameStore.getState().game, cash: note.amount + 100 },
  })
  expect(useGameStore.getState().payNoteEarly(note.id).success).toBe(true)
  written.push(useGameStore.getState().game.log.at(-1)!)

  useGameStore.getState().addLogReflection('Bora scura all’orizzonte: rinforzate le sartie.')
  written.push(useGameStore.getState().game.log.at(-1)!)

  for (const repaid of [true, false]) {
    const state = makeState({ era: 'e1', flags: { toninoOwed: 20 } })
    const tally: ToninoLoanTally = { toninoLoans: 0, toninoLoansRepaid: 0 }
    collectToninoLoan(state, { chance: () => repaid }, tally)
    written.push(state.log.at(-1)!)
  }

  const held = makeState({ era: 'e2' })
  held.flags.fleetPrejudice = true
  held.reputation.fleet = ERA2.prejudice.fleetRepCap
  for (let i = 0; i < ERA2.prejudice.seasonsAtCapToLift; i++) {
    capFleetReputation(held)
  }
  written.push(held.log.at(-1)!)

  return written
}

describe('logbook memories, notes and prologue entries read from the catalog', () => {
  it('keeps every chronicle template translated in all three languages', () => {
    const keys = Object.keys(logbookData.templates)
    expect(keys.length).toBeGreaterThanOrEqual(20)

    for (const key of keys) {
      const variants = LANGUAGES.map((lang) => logTemplate(lang, key))

      for (const [i, lang] of LANGUAGES.entries()) {
        expect(variants[i], `${key} is missing from ${lang}`).toBeDefined()
        expect(variants[i]!.trim().length, `${key} is empty in ${lang}`).toBeGreaterThan(0)
      }

      // A line that reads the same in two languages is a copy, not a
      // translation, and would show the same text whatever language is active.
      if (SAME_BY_DESIGN.has(key)) {
        continue
      }

      expect(
        new Set(variants).size,
        `${key} reads the same in two languages: ${variants.join(' | ')}`,
      ).toBe(LANGUAGES.length)
    }
  })

  it('carries no catalog template the chronicle file does not name', () => {
    const named = new Set(Object.keys(logbookData.templates))

    for (const lang of LANGUAGES) {
      for (const key of Object.keys(getCatalog(lang).logbook.templates)) {
        expect(named.has(key), `${key} is in ${lang} but missing from logbook.json`).toBe(true)
      }
    }
  })

  it('writes entries as keys and renders each one in all three languages', () => {
    const written = driveChronicleProducers()

    // The only entry allowed to carry prose is the player's own reflection.
    const keyed = written.filter((entry) => entry.vars?.text === undefined)
    expect(keyed.length, 'no keyed chronicle entry was written').toBeGreaterThanOrEqual(4)

    for (const entry of keyed) {
      const variants = LANGUAGES.map((lang) => {
        const line = formatLogEntry(lang, entry)

        expect(line.length, `${entry.templateKey} in ${lang}`).toBeGreaterThan(0)
        // Both a missing translation and an unfilled placeholder are visible.
        expect(line, `${entry.templateKey} in ${lang}`).not.toContain('%{')
        expect(line, `${entry.templateKey} in ${lang}`).not.toBe(entry.templateKey)

        return line
      })

      expect(new Set(variants).size, `${entry.templateKey}: ${variants.join(' | ')}`).toBe(
        LANGUAGES.length,
      )
    }

    // A reflection is the skipper's hand, not the game's copy: it survives
    // every language untouched.
    const reflection = written.find((entry) => typeof entry.vars?.text === 'string')!
    for (const lang of LANGUAGES) {
      expect(formatLogEntry(lang, reflection)).toBe(reflection.vars!.text)
    }
  })

  it('draws a chronicle memory in the language the player is reading', () => {
    const entry: LogEntry = {
      id: 'guard_memory',
      owner: 'bepi',
      date: { year: 1948, season: 'spring', day: 4 },
      era: 'e1',
      templateKey: 'log.event.e1_haul_out_reminder',
      vars: {},
      importance: 2,
    }

    for (const lang of LANGUAGES) {
      useGameStore.getState().initGame('narrative-draw', 'e1')
      useGameStore.getState().setLanguage(lang)
      useGameStore.setState({ game: { ...useGameStore.getState().game, log: [entry] } })

      const html = renderToString(<LogbookScreen initialTab={LogbookTab.Chronicle} />)

      expect(html, `the memory in ${lang}`).toContain(formatLogEntry(lang, entry))

      for (const other of LANGUAGES) {
        if (other === lang) {
          continue
        }

        expect(html, `${other} copy is still on screen`).not.toContain(formatLogEntry(other, entry))
      }
    }
  })
})
