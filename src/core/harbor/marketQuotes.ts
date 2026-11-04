/**
 * Daily fish market intelligence and quotes for Bellaria Lonja.
 * Provides live price index per Adriatic species, trends, and port supplies.
 */

import { SPECIES } from '../sea/catch.js'
import type { Season, SpeciesId } from '../types.js'
import { MARKET_SUPPLY } from '../balance.js'

export enum PriceTrend {
  Rising = 'rising',
  Stable = 'stable',
  Falling = 'falling',
}

export interface MarketSpeciesQuote {
  readonly species: SpeciesId
  /** Auction price in coins (§5.12): the lire is cosmetic and never prices a good. */
  readonly basePriceCoins: number
  readonly todayPriceCoins: number
  readonly trend: PriceTrend
}

export interface MarketBulletin {
  readonly quotes: readonly MarketSpeciesQuote[]
  readonly iceCostCoins: number
  readonly saltCostCoins: number
}

const BULLETIN_SPECIES: readonly SpeciesId[] = [
  'sardine',
  'anchovy',
  'cuttlefish',
  'mantis_shrimp',
  'red_mullet',
  'sole',
]

/**
 * Computes deterministic market quotes for Bellaria wholesale auction.
 */
export function getMarketQuotes(season: Season, day: number): MarketBulletin {
  const quotes: MarketSpeciesQuote[] = BULLETIN_SPECIES.map((id, index) => {
    const spec = SPECIES[id]
    const base = spec?.baseValue ?? MARKET_SUPPLY.baseFallback

    // Deterministic cyclical fluctuation per species and calendar day
    const offset = Math.sin((day + index * 2) * 0.9) * MARKET_SUPPLY.fluctuation
    const multiplier = Math.max(
      MARKET_SUPPLY.clampMin,
      Math.min(MARKET_SUPPLY.clampMax, 1.0 + offset),
    )
    const todayPriceCoins = Math.round(base * multiplier)

    let trend = PriceTrend.Stable
    if (offset > 0.08) {
      trend = PriceTrend.Rising
    } else if (offset < -0.08) {
      trend = PriceTrend.Falling
    }

    return {
      species: id,
      basePriceCoins: base,
      todayPriceCoins,
      trend,
    }
  })

  return {
    quotes,
    iceCostCoins: MARKET_SUPPLY.iceSupplyCostCoins,
    saltCostCoins: MARKET_SUPPLY.saltSupplyCostCoins,
  }
}
