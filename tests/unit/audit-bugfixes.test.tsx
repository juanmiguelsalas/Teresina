import { describe, expect, it, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { DayChoice, useGameStore } from '../../src/app/store.js'
import { Language } from '../../src/i18n/types.js'
import { SeaTableScreen } from '../../src/ui/screens/SeaTableScreen.js'
import { SortiePrepScreen } from '../../src/ui/screens/SortiePrepScreen.js'

describe('Audit bugfixes', () => {
  beforeEach(() => {
    useGameStore.getState().initGame('audit-seed')
    useGameStore.getState().setLanguage(Language.EN)
  })

  it('SeaTableScreen empty state has no hardcoded Italian text', () => {
    render(<SeaTableScreen />)
    expect(screen.queryByText(/ormeggiato nel porto-canale/i)).toBeNull()
  })

  it('SeaTableScreen does not render dead trawlDepth selector', () => {
    useGameStore.getState().decideDay(DayChoice.Sea)
    useGameStore.getState().prepSortie({
      zone: 'sotto_costa',
      crew: ['bepi', 'nina'],
      paired: false,
      provisions: 'standard',
      fuel: 0,
    })

    render(<SeaTableScreen />)
    expect(screen.queryByText(/Net depth/i)).toBeNull()
  })

  it('SortiePrepScreen keeps user zone selection even when selectedSeaZone is set', () => {
    useGameStore.getState().setSelectedSeaZone('largo')
    render(<SortiePrepScreen />)

    const mezzoBtn = screen.getByRole('button', { name: /Mezzo/i })
    fireEvent.click(mezzoBtn)
    expect(mezzoBtn.getAttribute('aria-pressed')).toBe('true')
  })

  it('SortiePrepScreen allows selecting fuel when boat has engine', () => {
    useGameStore.setState((s) => ({
      game: {
        ...s.game,
        cash: 50,
        boat: { ...s.game.boat, hasEngine: true },
      },
    }))

    const prepSpy = vi.spyOn(useGameStore.getState(), 'prepSortie')
    render(<SortiePrepScreen />)

    const fuelInput = screen.getByLabelText(/Fuel/i) as HTMLInputElement
    fireEvent.change(fuelInput, { target: { value: '4' } })

    const castOffBtn = screen.getByRole('button', { name: /Cast off/i })
    fireEvent.click(castOffBtn)

    expect(prepSpy).toHaveBeenCalledWith(expect.objectContaining({ fuel: 4 }))
    prepSpy.mockRestore()
  })

  it('SortiePrepScreen uses active family/hired crew instead of hardcoded Era I names', () => {
    useGameStore.setState((s) => ({
      game: {
        ...s.game,
        family: { ...s.game.family, crew: ['nina', 'ivo'] },
        flags: { ...s.game.flags, hiredCrew: ['remo'] },
      },
    }))

    const prepSpy = vi.spyOn(useGameStore.getState(), 'prepSortie')
    render(<SortiePrepScreen />)

    const castOffBtn = screen.getByRole('button', { name: /Cast off/i })
    fireEvent.click(castOffBtn)

    expect(prepSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        crew: expect.arrayContaining(['nina', 'ivo', 'remo']),
      }),
    )
    prepSpy.mockRestore()
  })
})
