import { describe, expect, it } from 'vitest'
import {
  PriceTrend,
  getMarketQuotes,
} from '../../src/core/harbor/marketQuotes.js'
import { MARKET_SUPPLY } from '../../src/core/balance.js'

describe('Bellaria Market Quotes', () => {
  it('generates market bulletin with quotes and supplies', () => {
    const bulletin = getMarketQuotes('autumn', 1)

    expect(bulletin.quotes.length).toBeGreaterThanOrEqual(4)
    expect(bulletin.iceCostCoins).toBe(MARKET_SUPPLY.iceSupplyCostCoins)
    expect(bulletin.saltCostCoins).toBe(MARKET_SUPPLY.saltSupplyCostCoins)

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
