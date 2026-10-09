/**
 * UI screen state and orchestrator tests (§12.1).
 *
 * Asserts the client state machine connects daily phases faithfully:
 *   Dawn ──► Prep ──► Sea ──► Market ──► Night ──► Settlement
 */

import { describe, expect, it } from 'vitest'
import { AppTab, DayChoice, DrawerVisibility, ShipPart, useGameStore } from '../../src/app/store.js'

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

    // 5. Sell catch
    const cashBefore = marketState.game.cash
    useGameStore.getState().sellCatch()
    const nightState = useGameStore.getState()

    expect(nightState.game.phase).toBe('night')
    expect(nightState.saleResult).not.toBeNull()
    expect(nightState.game.cash).toBeGreaterThanOrEqual(cashBefore)

    // 6. Finish day
    useGameStore.getState().finishDay()
    expect(useGameStore.getState().game.date.day).toBe(2)
    expect(useGameStore.getState().game.phase).toBe('dawn')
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
})
