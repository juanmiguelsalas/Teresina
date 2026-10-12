/**
 * Store flow contract tests (F0).
 *
 * Verifies parity between core campaign simulation rules and the interactive store.
 */

import { describe, expect, it } from 'vitest'
import { DayChoice, useGameStore } from '../../src/app/store.js'

describe('GameStore Flow and Engine Parity', () => {
  it('deducts sortie costs on prepSortie (standard provisions = 2 coins)', () => {
    useGameStore.getState().initGame('test-costs', 'e1')
    const initialCash = useGameStore.getState().game.cash

    useGameStore.getState().decideDay(DayChoice.Sea)
    useGameStore.getState().prepSortie({
      zone: 'sotto_costa',
      crew: ['bepi', 'nina'],
      paired: false,
      provisions: 'standard',
      fuel: 0,
    })

    const afterCash = useGameStore.getState().game.cash
    expect(afterCash).toBe(initialCash - 2)
  })

  it('transitions to market phase and allows selling when returning at sunset (block 8)', () => {
    useGameStore.getState().initGame('test-sunset-market', 'e1')
    useGameStore.getState().decideDay(DayChoice.Sea)
    useGameStore.getState().prepSortie({
      zone: 'sotto_costa',
      crew: ['bepi', 'nina'],
      paired: false,
      provisions: 'standard',
      fuel: 0,
    })

    const sortie = useGameStore.getState().game.sortie
    expect(sortie).toBeDefined()
    if (sortie) {
      sortie.block = 8
      sortie.hold.push({
        cardId: 'sardine_test',
        species: 'sardine',
        size: 'M',
        value: 10,
      })
    }

    useGameStore.getState().stepSea({ type: 'RETURN' })
    const arrivedState = useGameStore.getState()
    expect(arrivedState.game.phase).toBe('market')
    expect(arrivedState.game.catchStore.length).toBeGreaterThan(0)

    useGameStore.getState().sellCatch()
    const soldState = useGameStore.getState()
    expect(soldState.saleResult).not.toBeNull()
    expect(soldState.game.phase).toBe('market')
  })

  it('transitions to market phase when returning past B7 at night (block 9)', () => {
    useGameStore.getState().initGame('test-night-return', 'e1')
    useGameStore.getState().decideDay(DayChoice.Sea)
    useGameStore.getState().prepSortie({
      zone: 'sotto_costa',
      crew: ['bepi', 'nina'],
      paired: false,
      provisions: 'standard',
      fuel: 0,
    })

    const sortie = useGameStore.getState().game.sortie
    expect(sortie).toBeDefined()
    if (sortie) {
      sortie.block = 9
      sortie.hold.push({
        cardId: 'sardine_late',
        species: 'sardine',
        size: 'M',
        value: 10,
      })
    }

    useGameStore.getState().stepSea({ type: 'RETURN' })
    const state = useGameStore.getState()
    expect(state.game.phase).toBe('market')
  })

  it('handles invalid prepSortie (paired in sotto_costa) gracefully without throwing', () => {
    useGameStore.getState().initGame('test-guarded-pair', 'e1')
    useGameStore.getState().decideDay(DayChoice.Sea)

    expect(() => {
      useGameStore.getState().prepSortie({
        zone: 'sotto_costa',
        crew: ['bepi', 'nina', 'tonino'],
        paired: true,
        provisions: 'standard',
        fuel: 0,
      })
    }).not.toThrow()
  })

  it('resets landLog to empty array when finishDay advances day', () => {
    useGameStore.getState().initGame('test-land-log-reset', 'e1')
    useGameStore.getState().pushLandLog('Riposo in famiglia')
    expect(useGameStore.getState().game.landLog).toEqual(['Riposo in famiglia'])

    useGameStore.getState().finishDay()
    expect(useGameStore.getState().game.landLog).toEqual([])
  })
})
