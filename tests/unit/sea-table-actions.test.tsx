import { render, screen, fireEvent } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { AppTab, DayChoice, useGameStore } from '../../src/app/store.js'
import { SeaTableScreen } from '../../src/ui/screens/SeaTableScreen.js'

describe('SeaTableScreen fishing actions', () => {
  beforeEach(() => {
    useGameStore.getState().initGame('test-sea', 'e1')
  })

  it('offers a Go to Sea action when no sortie is active', () => {
    useGameStore.setState((s) => ({
      activeTab: AppTab.SeaTable,
      game: { ...s.game, sortie: undefined },
    }))

    render(<SeaTableScreen />)

    const goBtn = screen.getByRole('button', { name: /go to sea/i })
    expect(goBtn).toBeInTheDocument()

    fireEvent.click(goBtn)
    expect(useGameStore.getState().activeTab).toBe(AppTab.Game)
  })

  it('shows Conclude Sortie when sortie phase is arrived', () => {
    useGameStore.getState().decideDay(DayChoice.Sea)
    useGameStore.getState().prepSortie({
      zone: 'sotto_costa',
      crew: ['bepi', 'nina'],
      paired: false,
      provisions: 'standard',
      fuel: 0,
    })

    useGameStore.setState((s) => ({
      game: {
        ...s.game,
        phase: 'sea',
        sortie: s.game.sortie ? { ...s.game.sortie, phase: 'arrived' } : undefined,
      },
    }))

    render(<SeaTableScreen />)

    expect(screen.getByRole('button', { name: /conclude sortie/i })).toBeInTheDocument()
  })

  it('renders a prominent Haul Nets button when fishing', () => {
    useGameStore.getState().decideDay(DayChoice.Sea)
    useGameStore.getState().prepSortie({
      zone: 'sotto_costa',
      crew: ['bepi', 'nina'],
      paired: false,
      provisions: 'standard',
      fuel: 0,
    })

    render(<SeaTableScreen />)

    const haulButtons = screen.getAllByRole('button', { name: /haul nets/i })
    expect(haulButtons.length).toBeGreaterThanOrEqual(1)
    expect(haulButtons.some((btn) => !btn.hasAttribute('disabled'))).toBe(true)
  })
})
