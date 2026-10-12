/**
 * Osteria economy contract.
 *
 * §5.12 makes the game's coins the only currency with purchasing power and the
 * lire a cosmetic conversion (1 coin = 500 lire). The Osteria used to price its
 * fiasco and its briscola stakes as "Liras" yet charge them against `game.cash`
 * one-for-one, so a 50-"Lira" win paid 50 coins (25 000 lire). These tests hold
 * the tavern to the coins the rest of the economy uses.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { useGameStore } from '../../src/app/store.js'
import { Language } from '../../src/i18n/types.js'
import { getDailyRumors } from '../../src/core/tavern/rumors.js'
import { OsteriaModal } from '../../src/ui/components/OsteriaModal.js'

/** The single source of the fiasco price, mirrored from `rumors.ts`. */
const WINE_COST = 35
const WIN_PRIZE = 50
const LOSS_STAKE = 20

describe('Tavern rumors are priced in coins, not lire', () => {
  it('prices every fiasco in whole coins from one source and drops the costLiras field', () => {
    const rumors = getDailyRumors('spring', 'e1')
    expect(rumors).toHaveLength(3)

    for (const rumor of rumors) {
      expect(Number.isInteger(rumor.costCoins)).toBe(true)
      expect(rumor.costCoins).toBe(WINE_COST)
      expect('costLiras' in rumor).toBe(false)
    }
  })
})

describe('Osteria economy moves coins', () => {
  beforeEach(() => {
    useGameStore.getState().initGame('tavern-economy', 'e1')
    const game = useGameStore.getState().game
    useGameStore.setState({
      game: { ...game, cash: 100, family: { ...game.family, morale: 50 } },
    })
    // The modal's prose is Italian; assert against the Italian coin unit.
    useGameStore.getState().setLanguage(Language.IT)
  })

  it('charges a fiasco in coins and clamps cash at zero', () => {
    useGameStore.getState().spendTavern(-WINE_COST, 2)
    expect(useGameStore.getState().game.cash).toBe(100 - WINE_COST)
    expect(useGameStore.getState().game.family.morale).toBe(52)

    useGameStore.setState({ game: { ...useGameStore.getState().game, cash: 10 } })
    useGameStore.getState().spendTavern(-WINE_COST, 0)
    expect(useGameStore.getState().game.cash).toBe(0)
  })

  it('pays a briscola win in coins and never drives cash below zero on a loss', () => {
    useGameStore.getState().spendTavern(WIN_PRIZE, 5)
    expect(useGameStore.getState().game.cash).toBe(100 + WIN_PRIZE)

    useGameStore.setState({ game: { ...useGameStore.getState().game, cash: 5 } })
    useGameStore.getState().spendTavern(-LOSS_STAKE, -2)
    expect(useGameStore.getState().game.cash).toBe(0)
  })

  it('renders the cash box and the fiasco price in the localized coin unit, never in lire', () => {
    const { container } = render(<OsteriaModal onClose={() => {}} />)
    const text = container.textContent ?? ''

    expect(text).toContain('monete')
    expect(text).toContain(`${WINE_COST} monete`)
    expect(text).not.toContain('Liras')
    expect(text).not.toMatch(/\d+\s*L\./)
  })
})

describe('Briscola table pays its prize in coins', () => {
  it('credits 50 coins on a won match', () => {
    useGameStore.getState().initGame('tavern-briscola', 'e1')
    useGameStore.setState({
      game: {
        ...useGameStore.getState().game,
        cash: 100,
        family: { ...useGameStore.getState().game.family, morale: 50 },
      },
    })
    useGameStore.getState().setLanguage(Language.IT)

    render(<OsteriaModal onClose={() => {}} />)
    fireEvent.click(screen.getByText('Tavolo di Briscola'))

    // The dealt hands are fixed; leading the first card each trick wins all
    // three (see INITIAL_*_HAND in OsteriaModal), so the family takes the prize.
    const playFirstCard = (): void => {
      const card = Array.from(document.querySelectorAll('button')).find((b) =>
        /\d+ pt\b/.test(b.textContent ?? ''),
      )
      expect(card).toBeDefined()
      fireEvent.click(card as HTMLButtonElement)
    }
    playFirstCard()
    playFirstCard()
    playFirstCard()

    expect(useGameStore.getState().game.cash).toBe(100 + WIN_PRIZE)
  })
})
