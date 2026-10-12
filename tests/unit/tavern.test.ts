import { describe, expect, it } from 'vitest'
import {
  BriscolaWinner,
  CardSuit,
  calcMatchScore,
  createCard,
  resolveTrick,
} from '../../src/core/tavern/briscola.js'
import { RumorCategory, getDailyRumors } from '../../src/core/tavern/rumors.js'

describe('Briscola rules engine', () => {
  it('creates card with correct traditional values', () => {
    const ace = createCard(CardSuit.Coins, 1)
    expect(ace.points).toBe(11)
    expect(ace.power).toBe(10)

    const three = createCard(CardSuit.Coins, 3)
    expect(three.points).toBe(10)
    expect(three.power).toBe(9)

    const four = createCard(CardSuit.Cups, 4)
    expect(four.points).toBe(0)
    expect(four.power).toBe(4)
  })

  it('resolves tricks according to suit and rank hierarchy', () => {
    const aceCoins = createCard(CardSuit.Coins, 1)
    const kingCoins = createCard(CardSuit.Coins, 10)
    const resultSameSuit = resolveTrick(aceCoins, kingCoins, CardSuit.Cups)

    expect(resultSameSuit.winnerIsLead).toBe(true)
    expect(resultSameSuit.points).toBe(15)

    const twoCups = createCard(CardSuit.Cups, 2)
    const trumpTrick = resolveTrick(aceCoins, twoCups, CardSuit.Cups)
    expect(trumpTrick.winnerIsLead).toBe(false)
  })

  it('determines match outcome from points', () => {
    expect(calcMatchScore(15, 10)).toBe(BriscolaWinner.Player)
    expect(calcMatchScore(5, 20)).toBe(BriscolaWinner.Opponent)
    expect(calcMatchScore(10, 10)).toBe(BriscolaWinner.Draw)
  })
})

describe('Tavern rumors engine', () => {
  it('generates 3 distinct rumor categories for port visit', () => {
    const rumors = getDailyRumors('spring', 'e1')
    expect(rumors).toHaveLength(3)

    const categories = rumors.map((r) => r.category)
    expect(categories).toContain(RumorCategory.Weather)
    expect(categories).toContain(RumorCategory.Swarm)
    expect(categories).toContain(RumorCategory.Market)
  })
})
