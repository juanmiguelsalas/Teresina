import { describe, expect, it } from 'vitest'
import {
  ICE_SUPPLY_COST_COINS,
  SALT_SUPPLY_COST_COINS,
  PriceTrend,
  getMarketQuotes,
} from '../../src/core/harbor/marketQuotes.js'

describe('Bellaria Market Quotes', () => {
  it('generates market bulletin with quotes and supplies', () => {
    const bulletin = getMarketQuotes('autumn', 1)

    expect(bulletin.quotes.length).toBeGreaterThanOrEqual(4)
    expect(bulletin.iceCostCoins).toBe(ICE_SUPPLY_COST_COINS)
    expect(bulletin.saltCostCoins).toBe(SALT_SUPPLY_COST_COINS)

    const validTrends = Object.values(PriceTrend)
    for (const quote of bulletin.quotes) {
      expect(quote.basePriceCoins).toBeGreaterThan(0)
      expect(quote.todayPriceCoins).toBeGreaterThan(0)
      expect(validTrends).toContain(quote.trend)
    }
  })

  it('fluctuates quotes deterministically across calendar days', () => {
    const day1 = getMarketQuotes('autumn', 1)
    const day2 = getMarketQuotes('autumn', 2)

    expect(day1.quotes).not.toEqual(day2.quotes)
  })
})
