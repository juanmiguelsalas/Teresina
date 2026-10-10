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

  it('sets phase to land when arriving after B7 (sunset)', () => {
    useGameStore.getState().initGame('test-night-market', 'e1')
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
      // Fast-forward sortie past B7 (block 8)
      sortie.block = 8
    }

    useGameStore.getState().stepSea({ type: 'RETURN' })
    const state = useGameStore.getState()
    expect(state.game.phase).toBe('land')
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
})
