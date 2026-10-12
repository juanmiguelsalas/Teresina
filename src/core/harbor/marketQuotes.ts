/**
 * Daily fish market intelligence and quotes for Bellaria Lonja.
 * Provides live price index per Adriatic species, trends, and port supplies.
 */

import { SPECIES } from '../sea/catch.js'
import type { Season, SpeciesId } from '../types.js'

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

export const ICE_SUPPLY_COST_COINS = 35
export const SALT_SUPPLY_COST_COINS = 20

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
    const base = spec?.baseValue ?? 50

    // Deterministic cyclical fluctuation per species and calendar day
    const offset = Math.sin((day + index * 2) * 0.9) * 0.25
    const multiplier = Math.max(0.7, Math.min(1.4, 1.0 + offset))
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
    iceCostCoins: ICE_SUPPLY_COST_COINS,
    saltCostCoins: SALT_SUPPLY_COST_COINS,
  }
}
