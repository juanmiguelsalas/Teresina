/**
 * Port-side tavern rumor engine for the Osteria dei Pescatori.
 * Offers weather warnings, fish school intelligence, and harbor trade hints.
 *
 * The engine deals *which* rumor, never *what* it says: each one is a key into
 * `osteria.rumors`, resolved when the Osteria draws it, so the four-corner talk
 * of the tavern reads in whichever language the campaign is played in.
 */

import type { EraId, Season } from '../types.js'
import { OSTERIA } from '../balance.js'

export enum RumorCategory {
  Weather = 'weather',
  Swarm = 'swarm',
  Market = 'market',
}

export interface TavernRumor {
  /** `osteria.rumors` index — the id of the text, not of the visit. */
  id: string
  category: RumorCategory
  /** Catalog key the Osteria renders, e.g. `osteria.rumors.weather_1`. */
  textKey: string
  /** Price of the fiasco, in the game's coins — its only currency with purchasing power. */
  costCoins: number
}

// Use OSTERIA balance constant for wine jug cost
const WINE_JUG_COST_COINS = OSTERIA.wine.wineJugCostCoins

/** How many texts each category deals from; all of them live in the catalog. */
export const RUMORS_PER_CATEGORY = 3

/**
 * Generates available tavern rumors for current port visit.
 */
export function getDailyRumors(season: Season, era: EraId): readonly TavernRumor[] {
  const categories = [RumorCategory.Weather, RumorCategory.Swarm, RumorCategory.Market]

  return categories.map((category, i) => {
    // Deterministic pick: the same port visit always deals the same three, and
    // the id is the text's, so unlocking one rumor cannot unlock another.
    const idx = (season.length + era.length + i) % RUMORS_PER_CATEGORY

    return {
      id: `${category}_${idx}`,
      category,
      textKey: `osteria.rumors.${category}_${idx}`,
      costCoins: WINE_JUG_COST_COINS,
    }
  })
}
