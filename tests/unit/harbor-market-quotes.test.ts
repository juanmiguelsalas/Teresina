import { describe, expect, it } from 'vitest'
import {
  ICE_SUPPLY_COST_LIRAS,
  SALT_SUPPLY_COST_LIRAS,
  PriceTrend,
  getMarketQuotes,
} from '../../src/core/harbor/marketQuotes.js'

describe('Bellaria Market Quotes', () => {
  it('generates market bulletin with quotes and supplies', () => {
    const bulletin = getMarketQuotes('autumn', 1)

    expect(bulletin.quotes.length).toBeGreaterThanOrEqual(4)
    expect(bulletin.iceCostLiras).toBe(ICE_SUPPLY_COST_LIRAS)
    expect(bulletin.saltCostLiras).toBe(SALT_SUPPLY_COST_LIRAS)

    const validTrends = Object.values(PriceTrend)
    for (const quote of bulletin.quotes) {
      expect(quote.basePriceLiras).toBeGreaterThan(0)
      expect(quote.todayPriceLiras).toBeGreaterThan(0)
      expect(validTrends).toContain(quote.trend)
    }
  })

  it('fluctuates quotes deterministically across calendar days', () => {
    const day1 = getMarketQuotes('autumn', 1)
    const day2 = getMarketQuotes('autumn', 2)

    expect(day1.quotes).not.toEqual(day2.quotes)
  })
})
