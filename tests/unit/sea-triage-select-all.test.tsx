import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { DayChoice, useGameStore } from '../../src/app/store.js'
import { SeaTableScreen } from '../../src/ui/screens/SeaTableScreen.js'
import type { HauledCard } from '../../src/core/types.js'

describe('SeaTableScreen haul triage bulk selection', () => {
  beforeEach(() => {
    useGameStore.getState().initGame('test-triage-select-all', 'e1')
    useGameStore.getState().decideDay(DayChoice.Sea)
    useGameStore.getState().prepSortie({
      zone: 'sotto_costa',
      crew: ['bepi', 'nina'],
      paired: false,
      provisions: 'standard',
      fuel: 0,
    })

    const testHaul: HauledCard[] = [
      {
        cardId: 'haul_fish_1',
        card: { kind: 'fish', id: 'sardine', size: 'M', bank: 'coastal' },
      },
      {
        cardId: 'haul_fish_2',
        card: { kind: 'fish', id: 'red_mullet', size: 'L', bank: 'coastal' },
      },
      {
        cardId: 'haul_special_1',
        card: { kind: 'special', id: 'weed' },
      },
    ]

    const sortie = useGameStore.getState().game.sortie
    if (sortie) {
      sortie.currentHaul = testHaul
    }
  })

  it('selects and deselects all fish in the haul via toggle button', () => {
    render(<SeaTableScreen />)

    const selectAllBtn = screen.getByText(/Seleziona tutto|Seleccionar todo|Select All/i)
    expect(selectAllBtn).toBeDefined()

    // 1. Click Select All: only fish cards are selected
    fireEvent.click(selectAllBtn)

    const fishCard1 = screen.getByRole('button', { name: /sardina|sardine/i })
    const fishCard2 = screen.getByRole('button', { name: /triglia|salmonete|red mullet/i })
    const specialCard = screen.getByRole('button', { name: /weed/i })

    expect(fishCard1.getAttribute('aria-pressed')).toBe('true')
    expect(fishCard2.getAttribute('aria-pressed')).toBe('true')
    expect(specialCard.getAttribute('aria-pressed')).toBe('false')

    // 2. Button text flips to Deselect All
    const deselectAllBtn = screen.getByText(/Deseleziona tutto|Deseleccionar todo|Deselect All/i)
    expect(deselectAllBtn).toBeDefined()

    // 3. Click Deselect All: all cards unselected
    fireEvent.click(deselectAllBtn)

    expect(fishCard1.getAttribute('aria-pressed')).toBe('false')
    expect(fishCard2.getAttribute('aria-pressed')).toBe('false')

    // 4. Individual card selection remains functional
    fireEvent.click(fishCard1)
    expect(fishCard1.getAttribute('aria-pressed')).toBe('true')
    expect(fishCard2.getAttribute('aria-pressed')).toBe('false')

    // Since not all fish are selected, button shows Select All
    expect(screen.getByText(/Seleziona tutto|Seleccionar todo|Select All/i)).toBeDefined()
  })
})
