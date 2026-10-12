import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { useGameStore } from '../../src/app/store.js'
import { HarborScreen } from '../../src/ui/screens/HarborScreen.js'

describe('HarborScreen interactive gameplay', () => {
  beforeEach(() => {
    useGameStore.getState().initGame('test-harbor', 'e1')
  })

  it('renders title, Canal Uso hydrography and land actions', () => {
    render(<HarborScreen />)

    expect(screen.getByRole('heading', { level: 1 })).toBeDefined()
    expect(screen.getAllByText(/Uso Canal|Canal Uso/i).length).toBeGreaterThan(0)
    expect(screen.getByText(/\/ 3/i)).toBeDefined()
  })

  it('allows selecting home landmark and executing family activities', () => {
    render(<HarborScreen />)

    // Select the Home landmark hotspot
    const homeHotspot = screen.getByLabelText(/Hogar Familia Scarpa|Scarpa Family Hearth/i)
    fireEvent.click(homeHotspot)

    // Meal action button should be rendered
    const mealBtn = screen.getByText(/Comer Juntos|Dine Together|Mangiare Insieme/i)
    expect(mealBtn).toBeDefined()

    const initialActions = useGameStore.getState().landActionsLeft
    fireEvent.click(mealBtn)

    expect(useGameStore.getState().landActionsLeft).toBe(initialActions - 1)
  })

  it('opens and closes the market quotes modal', () => {
    render(<HarborScreen />)

    // Select Market landmark
    const marketHotspot = screen.getByLabelText(/Lonja Municipal|Municipal Fish Market/i)
    fireEvent.click(marketHotspot)

    const viewBtn = screen.getByText(/Consultar Precios de Lonja|Inspect Market Price List/i)
    fireEvent.click(viewBtn)

    // Modal should be open
    expect(
      screen.getByText(/Lonja Municipal y Cotizaciones|Municipal Fish Market & Daily/i),
    ).toBeDefined()

    // Close modal
    const closeBtn = screen.getByText(/Cerrar Pizarra|Close Slate/i)
    fireEvent.click(closeBtn)

    expect(screen.queryByText(/Cerrar Pizarra|Close Slate/i)).toBeNull()
  })
})
