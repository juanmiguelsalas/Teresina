/**
 * UI screen state and orchestrator tests (§12.1).
 *
 * Asserts the client state machine connects daily phases faithfully:
 *   Dawn ──► Prep ──► Sea ──► Market ──► Night ──► Settlement
 */

import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AppTab, DayChoice, DrawerVisibility, ShipPart, useGameStore } from '../../src/app/store.js'
import { MarketScreen } from '../../src/ui/screens/MarketScreen.js'

describe('GameStore and UI screen orchestrator', () => {
  it('opens in Era I Spring 1948 at Dawn with forecast', () => {
    useGameStore.getState().initGame('test-dawn', 'e1')
    const state = useGameStore.getState()

    expect(state.game.era).toBe('e1')
    expect(state.game.date.year).toBe(1948)
    expect(state.game.date.season).toBe('spring')
    expect(state.game.date.day).toBe(1)
    expect(state.game.phase).toBe('dawn')
    expect(state.forecast).not.toBeNull()
    expect(state.forecast?.top3.length).toBe(3)
    expect(state.context?.fleet).toBeDefined()
  })

  it('navigates to land day and advances to next dawn', () => {
    useGameStore.getState().initGame('test-land', 'e1')

    useGameStore.getState().decideDay(DayChoice.Land)
    expect(useGameStore.getState().game.phase).toBe('land')

    useGameStore.getState().finishDay()
    const state = useGameStore.getState()

    expect(state.game.date.day).toBe(2)
    expect(state.game.phase).toBe('dawn')
  })

  it('runs complete sea loop: prep -> sea -> haul -> return -> market -> night', () => {
    useGameStore.getState().initGame('test-sea-loop', 'e1')

    // 1. Decide sea
    useGameStore.getState().decideDay(DayChoice.Sea)
    expect(useGameStore.getState().game.phase).toBe('prep')

    // 2. Prep sortie
    useGameStore.getState().prepSortie({
      zone: 'sotto_costa',
      crew: ['bepi', 'nina'],
      paired: false,
      provisions: 'standard',
      fuel: 0,
    })

    const seaState = useGameStore.getState()
    expect(seaState.game.phase).toBe('sea')
    expect(seaState.game.sortie).toBeDefined()
    expect(seaState.game.sortie?.zone).toBe('sotto_costa')

    // 3. Haul nets
    useGameStore.getState().stepSea({ type: 'HAUL' })
    const haulState = useGameStore.getState()
    expect(haulState.game.sortie?.block).toBeGreaterThanOrEqual(1)

    // 4. Return to port
    useGameStore.getState().stepSea({ type: 'RETURN' })
    const marketState = useGameStore.getState()
    expect(marketState.game.phase).toBe('market')

    // 5. Sell catch keeps phase at market for review
    const cashBefore = marketState.game.cash
    useGameStore.getState().sellCatch()
    const soldState = useGameStore.getState()

    expect(soldState.game.phase).toBe('market')
    expect(soldState.saleResult).not.toBeNull()
    expect(soldState.game.cash).toBeGreaterThanOrEqual(cashBefore)

    // 6. Explicitly proceed to night
    useGameStore.getState().proceedToNight()
    expect(useGameStore.getState().game.phase).toBe('night')

    // 7. Finish day
    useGameStore.getState().finishDay()
    expect(useGameStore.getState().game.date.day).toBe(2)
    expect(useGameStore.getState().game.phase).toBe('dawn')
  })

  it('renders friendly crate label in market breakdown instead of raw crate id', () => {
    useGameStore.getState().initGame('test-market-label', 'e1')
    useGameStore.getState().decideDay(DayChoice.Sea)
    useGameStore.getState().prepSortie({
      zone: 'sotto_costa',
      crew: ['bepi', 'nina'],
      paired: false,
      provisions: 'standard',
      fuel: 0,
    })
    useGameStore.getState().stepSea({ type: 'HAUL' })
    const currentHaul = useGameStore.getState().game.sortie?.currentHaul ?? []
    useGameStore.getState().stepSea({
      type: 'SELECT_CATCH',
      keep: currentHaul.map((h) => h.cardId),
    })
    useGameStore.getState().stepSea({ type: 'RETURN' })
    useGameStore.getState().sellCatch()

    const state = useGameStore.getState()
    expect(state.saleResult?.lines.length).toBeGreaterThan(0)

    const html = renderToString(React.createElement(MarketScreen))
    expect(html).not.toContain('crate_')
    expect(html).toMatch(/\((crate|caja|cassa) #1: [^,]+, [SML]\)/)
  })

  it('toggles logbook visibility drawer with enum', () => {
    useGameStore.getState().initGame('test-drawer', 'e1')
    expect(useGameStore.getState().logbookOpen).toBe(false)

    useGameStore.getState().setLogbook(DrawerVisibility.Open)
    expect(useGameStore.getState().logbookOpen).toBe(true)

    useGameStore.getState().setLogbook(DrawerVisibility.Toggle)
    expect(useGameStore.getState().logbookOpen).toBe(false)
  })

  it('switches between game and lab mode', () => {
    useGameStore.getState().initGame('test-tab', 'e1')
    expect(useGameStore.getState().activeTab).toBe(AppTab.Game)

    useGameStore.getState().setActiveTab(AppTab.Lab)
    expect(useGameStore.getState().activeTab).toBe(AppTab.Lab)

    useGameStore.getState().setActiveTab(AppTab.Game)
    expect(useGameStore.getState().activeTab).toBe(AppTab.Game)
  })

  it('transitions to quarterly settlement on season close', () => {
    useGameStore.getState().initGame('test-settle', 'e1')

    // Fast-forward to last day of spring (day 6)
    useGameStore.setState({
      game: {
        ...useGameStore.getState().game,
        date: { year: 1948, season: 'spring', day: 6 },
      },
    })

    useGameStore.getState().finishDay()
    const settleState = useGameStore.getState()

    expect(settleState.game.phase).toBe('settlement')
    expect(settleState.settlementReport).not.toBeNull()

    // Advance to next season (summer)
    useGameStore.getState().finishSettlement()
    const nextSeason = useGameStore.getState()

    expect(nextSeason.game.date.season).toBe('summer')
    expect(nextSeason.game.date.day).toBe(1)
    expect(nextSeason.game.phase).toBe('dawn')
  })

  it('concludes stranded sortie and advances to nightfall', () => {
    useGameStore.getState().initGame('test-stranded', 'e1')

    useGameStore.getState().decideDay(DayChoice.Sea)
    useGameStore.getState().prepSortie({
      zone: 'largo',
      crew: ['bepi', 'nina'],
      paired: false,
      provisions: 'standard',
      fuel: 0,
    })

    // Simulate stranded condition: stamina exhausted and stranded at sea
    const state = useGameStore.getState().game
    if (state.sortie) {
      state.sortie.phase = 'stranded'
      state.sortie.stamina = 0
      state.sortie.distanceLeft = 1
    }

    // Attempt to conclude stranded sortie
    useGameStore.getState().concludeSortie()

    const nightState = useGameStore.getState()
    expect(nightState.game.phase).toBe('night')
    expect(nightState.game.flags.fleetStrandings).toBe(1)

    // Finish night to reach next day dawn
    useGameStore.getState().finishDay()
    expect(useGameStore.getState().game.phase).toBe('dawn')
    expect(useGameStore.getState().game.date.day).toBe(2)
  })

  it('handles shipyard repairs, shore resting, and phase transitions cleanly', () => {
    useGameStore.getState().initGame('test-actions', 'e1')

    // Set initial condition and treasury
    useGameStore.setState({
      game: {
        ...useGameStore.getState().game,
        cash: 100,
        boat: {
          ...useGameStore.getState().game.boat,
          condition: {
            ...useGameStore.getState().game.boat.condition,
            hull: 50,
            sails: 60,
            rigging: 70,
            gear: 40,
          },
        },
        family: {
          ...useGameStore.getState().game.family,
          morale: 80,
        },
      },
    })

    // Test repairPart
    const repaired = useGameStore.getState().repairPart(ShipPart.Hull, 10)
    expect(repaired).toBe(true)
    expect(useGameStore.getState().game.cash).toBe(90)
    expect(useGameStore.getState().game.boat.condition.hull).toBe(60)

    // Test restFamily
    useGameStore.getState().restFamily()
    expect(useGameStore.getState().game.family.morale).toBe(85)

    // Test mendGear
    useGameStore.getState().mendGear()
    expect(useGameStore.getState().game.boat.condition.gear).toBe(55)

    // Test proceedToNight
    useGameStore.getState().proceedToNight()
    expect(useGameStore.getState().game.phase).toBe('night')
  })

  it('handles storm choice with lighten and hold alternatives', () => {
    useGameStore.getState().initGame('test-storm-choice', 'e1')
    useGameStore.getState().decideDay(DayChoice.Sea)
    useGameStore.getState().prepSortie({
      zone: 'sotto_costa',
      crew: ['bepi', 'nina'],
      paired: false,
      provisions: 'standard',
      fuel: 0,
    })

    const state = useGameStore.getState().game
    expect(state.sortie).toBeDefined()

    // Inject pending storm onto active sortie
    useGameStore.setState({
      game: {
        ...state,
        sortie: {
          ...state.sortie!,
          pendingStorm: {
            damage: 25,
            wind: { direction: 'bora', strength: 3 },
            duringHaul: false,
            stormIndex: 1,
          },
        },
      },
    })

    // Resolve storm by holding (lighten = false)
    useGameStore.getState().stepSea({ type: 'STORM_CHOICE', lighten: false })
    const afterStorm = useGameStore.getState().game.sortie
    expect(afterStorm?.pendingStorm).toBeUndefined()
    expect(afterStorm?.noMoreHauls).toBe(true)
  })

  it('resolves pending sieve choice on bed dredge', () => {
    useGameStore.getState().initGame('test-sieve-choice', 'e2')
    useGameStore.getState().decideDay(DayChoice.Sea)
    useGameStore.getState().prepSortie({
      zone: 'sotto_costa',
      crew: ['bepi', 'nina'],
      paired: false,
      provisions: 'standard',
      fuel: 0,
    })

    const state = useGameStore.getState().game
    expect(state.sortie).toBeDefined()

    // Setup bed and pending sieve on sortie state
    useGameStore.setState({
      game: {
        ...state,
        beds: {
          bed_uso: { biomass: 100, capacity: 100, closed: false },
        },
        sortie: {
          ...state.sortie!,
          zone: 'bed_uso',
          pendingSieve: {
            bedId: 'bed_uso',
            species: 'striped_venus',
            full: 10,
          },
        },
      },
    })

    // Resolve sieve with strict choice
    useGameStore.getState().stepSea({ type: 'SIEVE', choice: 'strict' })
    const afterSieve = useGameStore.getState().game.sortie
    expect(afterSieve?.pendingSieve).toBeUndefined()
    expect(afterSieve?.bedTake?.bed_uso).toBeGreaterThan(0)
  })

  it('limits land activities to 3 per day and prevents exploits', () => {
    useGameStore.getState().initGame('test-land-limits', 'e1')
    useGameStore.getState().decideDay(DayChoice.Land)

    expect(useGameStore.getState().landActionsLeft).toBe(3)

    useGameStore.getState().shoreRest()
    expect(useGameStore.getState().landActionsLeft).toBe(2)

    const initialVillageRep = useGameStore.getState().game.reputation.village ?? 0
    useGameStore.getState().visitFamily()
    expect(useGameStore.getState().landActionsLeft).toBe(1)
    expect(useGameStore.getState().game.reputation.village).toBe(initialVillageRep + 1)

    useGameStore.getState().docksideRepair('hull')
    expect(useGameStore.getState().landActionsLeft).toBe(0)

    // Fourth action should be rejected/ignored
    const repBeforeFourth = useGameStore.getState().game.reputation.village
    useGameStore.getState().visitFamily()
    expect(useGameStore.getState().landActionsLeft).toBe(0)
    expect(useGameStore.getState().game.reputation.village).toBe(repBeforeFourth)
  })

  it('updates sail design through store action', () => {
    useGameStore.getState().initGame('test-sail-design', 'e1')

    useGameStore.getState().updateSailDesign({
      baseColor: 'ochre',
      pattern: 'diagonal',
      patternColor: 'salt_white',
      symbol: 'star',
      symbolColor: 'pitch_black',
      symbolPosition: 'center',
    })

    expect(useGameStore.getState().game.sail.baseColor).toBe('ochre')
    expect(useGameStore.getState().game.sail.pattern).toBe('diagonal')
  })

  it('triggers historical event modal and resolves player choice', () => {
    useGameStore.getState().initGame('test-events', 'e1')

    const mockEvent = {
      id: 'e1_test_event',
      kind: 'story' as const,
      trigger: {},
      once: false,
      textKey: 'e1_test_text',
      choices: [
        {
          id: 'choice_a',
          textKey: 'e1_choice_a',
          effects: [{ kind: 'cash' as const, delta: 15 }],
        },
      ],
    }

    useGameStore.setState({ pendingEvent: { event: mockEvent } })
    expect(useGameStore.getState().pendingEvent).not.toBeNull()

    const initialCash = useGameStore.getState().game.cash
    useGameStore.getState().resolveEventChoice('choice_a')

    expect(useGameStore.getState().pendingEvent).toBeNull()
    expect(useGameStore.getState().game.cash).toBe(initialCash + 15)
  })
})
