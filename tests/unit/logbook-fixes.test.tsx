/**
 * Tests verifying fixes for issues discovered in the Logbook audit:
 * - Chronicle log template expansion (no raw template keys)
 * - Promissory note maturity calculation from dueInSeasons
 * - Heirloom lost / seized handling
 * - Tonino partnership hidden when undefined
 * - Complete localization without hardcoded strings
 */

import { beforeEach, describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { LogbookScreen, LogbookTab } from '../../src/ui/screens/LogbookScreen.js'
import { useGameStore } from '../../src/app/store.js'
import { Language } from '../../src/i18n/types.js'
import type { Cambiale, LogEntry } from '../../src/core/types.js'

describe('Logbook audit fixes', () => {
  beforeEach(() => {
    useGameStore.getState().initGame('test-logbook-fixes', 'e1')
    useGameStore.getState().setLanguage(Language.ES)
  })

  it('resolves logbook template keys into narrative sentences instead of raw keys', () => {
    const rawEntry: LogEntry = {
      id: 'test_log_haul_out',
      owner: 'bepi',
      date: { season: 'winter', year: 1948, day: 10 },
      era: 'e1',
      templateKey: 'log.event.e1_haul_out_reminder',
      vars: { date: 'Invierno 10, 1948' },
      importance: 1,
    }

    useGameStore.setState({
      game: {
        ...useGameStore.getState().game,
        log: [rawEntry],
      },
    })

    const html = renderToString(<LogbookScreen initialTab={LogbookTab.Chronicle} />)
    expect(html).not.toContain('log.event.e1_haul_out_reminder')
    expect(html).toContain('Mastro Gigi')
  })

  it('correctly calculates maturity season and year for notes with dueInSeasons', () => {
    const noteWithTerm: Cambiale = {
      id: 'term_note_1',
      creditor: 'squero',
      amount: 40,
      issuedSeason: 'spring',
      issuedYear: 1948,
      dueInSeasons: 2, // Should mature in Autumn 1948
      interestPerSeason: 0,
      strikes: 0,
    }

    useGameStore.setState({
      game: {
        ...useGameStore.getState().game,
        notes: [noteWithTerm],
      },
    })

    const html = renderToString(<LogbookScreen initialTab={LogbookTab.Accounts} />)
    expect(html).toContain('Otoño')
    expect(html).toContain('1948')
  })

  it('does not display Penelo when heirloom has been seized', () => {
    useGameStore.setState({
      game: {
        ...useGameStore.getState().game,
        heirloom: undefined,
      },
    })

    const html = renderToString(<LogbookScreen initialTab={LogbookTab.Boat} />)
    expect(html).not.toContain('Penelo Veleta')
    expect(html).toContain('Sin reliquia')
  })

  it('hides Tonino paranza partnership section when partnership is undefined in later eras', () => {
    useGameStore.setState({
      game: {
        ...useGameStore.getState().game,
        era: 'e3',
        partnership: undefined,
      },
    })

    const html = renderToString(<LogbookScreen initialTab={LogbookTab.Reputation} />)
    expect(html).not.toContain('Sociedad a la Paranza')
  })

  it('does not leak untranslated Italian strings in Spanish mode', () => {
    const html = renderToString(<LogbookScreen initialTab={LogbookTab.Accounts} />)
    expect(html).not.toContain('Equivalente in Lire')
  })
})
