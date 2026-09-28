/**
 * The weather half of the sea table (§5.2).
 *
 * This module owns the `weather` stream and nothing else. That boundary is the
 * whole point: if a card reveal and a catch draw shared a generator, adding a
 * forecast card would re-roll every haul of the day, and none of the recorded
 * simulations would remain comparable (§13.5).
 *
 * The data lives in content/rules/weather.json, transcribed from the guide.
 * Nothing here invents a number.
 */
import weatherData from '../../../content/rules/weather.json' with { type: 'json' }
import {
  CALM_PROGRESS,
  DAY_DECK_SIZE as DAY_DECK_SIZE_B,
  FORECAST_REVEALED,
  FORECAST_TOP,
  SQUALL_TENSION,
  STORM as STORM_BALANCE,
  STORM_TENSION,
  TENSION_FLOOR,
  travelBlocks,
} from '../balance.js'
import type { Rng } from '../rng.js'
import type { ComponentId, Season, Wind, WindDirection } from '../types.js'

export const DAY_DECK_SIZE = DAY_DECK_SIZE_B
export { STORM_TENSION, SQUALL_TENSION, TENSION_FLOOR, FORECAST_TOP, FORECAST_REVEALED }

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export interface WeatherCard {
  id: string
  wind: WindDirection | null
  strength: number | null
  tension: number
  text: string
  /** `fog`, `squall` and `clearing` carry no wind and keep the prevailing one. */
  keepsWind?: boolean
  clears?: boolean
  calmBlocksSailing?: boolean
  returnTension?: number
  strength3Travel?: boolean
  pushedOffshore?: boolean
  nextHaulDrawPenalty?: number
  hidesNextForecast?: boolean
  squall?: boolean
}

const RAW = weatherData.cards as Record<string, Omit<WeatherCard, 'id'>>

export const WEATHER_CARDS: Record<string, WeatherCard> = Object.fromEntries(
  Object.entries(RAW).map(([id, card]) => [id, { id, ...card }]),
)

export const SEASON_DECKS = weatherData.seasonDecks as Record<Season, Record<string, number>>

export type TravelDirection = 'out' | 'back'

type StormProfile = Record<ComponentId, number | 'ifHauling'>

/**
 * The storm damage coefficients come from balance.json, not from here: §14.4
 * says numbers are changed in one place, and a coefficient that lives next to
 * the card it interacts with is a coefficient nobody will find.
 */
export const STORM_PROFILES = STORM_BALANCE.profiles as unknown as Record<
  WindDirection,
  StormProfile
>

// ---------------------------------------------------------------------------
// The day deck (§5.2.3)
// ---------------------------------------------------------------------------

/**
 * Build the day's deck: the season composition expanded to 30 cards, shuffled
 * with the `weather` stream, top 14 taken.
 *
 * If a sortie exhausts them, the remaining 16 are reshuffled and dealt again
 * (§5.2.3 step 1). The loop calls this again rather than tracking a cursor,
 * because "reshuffle the rest" is a different distribution than "continue
 * drawing" and the guide means the former.
 */
export function buildDayDeck(season: Season, rng: Rng, cards?: string[]): string[] {
  if (cards && cards.length > 0) return shuffle(rng, cards)

  const pool: string[] = []
  for (const [cardId, count] of Object.entries(SEASON_DECKS[season])) {
    for (let i = 0; i < count; i++) pool.push(cardId)
  }
  const dealt = shuffle(rng, pool)
  return dealt.slice(0, DAY_DECK_SIZE)
}

/** Fisher-Yates, using only the supplied generator. */
function shuffle<T>(rng: Rng, items: T[]): T[] {
  const out = items.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = rng.int(0, i + 1)
    const tmp = out[i]!
    out[i] = out[j]!
    out[j] = tmp
  }
  return out
}

// ---------------------------------------------------------------------------
// Forecast (§5.2.3 step 2)
// ---------------------------------------------------------------------------

export interface Forecast {
  /** The top 3 cards of the day deck, in deck order. */
  top3: string[]
  /** Which of the top 3 the player sees face up. */
  revealed: string[]
  /**
   * Which of `top3` are face up, as indices.
   *
   * `revealed` is the same cards by name, and anything that needs *what* is
   * facing up should use that — `initialWind` and the bots' read both do. This
   * is here for a view, and it is here because §5.2.3 deals fourteen cards with
   * replacement: the top three really can hold the same card twice, and a view
   * asking `revealed.includes(id)` then paints both copies face up and loses
   * the card that is meant to be face down. The rules are id-shaped and never
   * need it; only a picture of the rules does.
   */
  revealedAt: number[]
  /** The face-down card, if any. The UI shows its back. */
  faceDown?: string
}

/**
 * Show 2 of the top 3, chosen at random, the third face down.
 *
 * The choice uses the `weather` stream, not a second one: it is weather
 * information, and a separate stream would be a stream that only ever holds
 * three cards' worth of entropy.
 */
export function buildForecast(dayDeck: string[], rng: Rng, revealAll = false): Forecast {
  // The forecast is always about the top 3, whatever the modifiers. Slicing
  // first means `read_the_bora` reveals three cards rather than the whole deck.
  const top3 = dayDeck.slice(0, FORECAST_TOP)

  if (revealAll || top3.length <= FORECAST_REVEALED) {
    return { top3, revealed: top3.slice(), revealedAt: top3.map((_, i) => i) }
  }

  // Shuffled as indices, not as cards, so a top 3 holding the same card twice
  // still knows which copy is which. Shuffling the indices draws from `rng` the
  // same number of times shuffling the cards would, so the weather stream
  // lands in the same place either way and the simulation does not move.
  const order = shuffle(
    rng,
    top3.map((_, i) => i),
  )
  const revealedAt = order.slice(0, FORECAST_REVEALED)
  const revealed = revealedAt.map((i) => top3[i]!)
  const down = order[FORECAST_REVEALED]
  const faceDown = down === undefined ? undefined : top3[down]
  return { top3, revealed, revealedAt, ...(faceDown ? { faceDown } : {}) }
}

// ---------------------------------------------------------------------------
// Revealing a card
// ---------------------------------------------------------------------------

export interface RevealResult {
  card: WeatherCard
  /** Tension after applying the card. Never below the floor. */
  tension: number
  /** The tension the card added, which may be 0 if the floor absorbed it. */
  delta: number
  /** Prevailing wind after the card. fog/squall/clearing leave it unchanged. */
  wind: Wind
  /** A storm triggered by this card, if so. */
  storm?: boolean
  /** The card penalized the next haul (§5.2.1 `fog`). */
  fogPenalty?: number
}

/**
 * Reveal one card and apply it.
 *
 * Prevailing wind is the wind of the most recently revealed card that HAS a
 * wind; fog, squall and clearing do not change it. The tension floor is
 * absolute: a run of `clearing` cards cannot bank credit.
 */
export function revealCard(cardId: string, current: { tension: number; wind: Wind }): RevealResult {
  const card = WEATHER_CARDS[cardId]
  if (!card) throw new Error(`revealCard: unknown weather card "${cardId}"`)

  const raw = current.tension + card.tension
  const tension = Math.max(TENSION_FLOOR, raw)
  const delta = tension - current.tension

  const wind: Wind = card.wind
    ? { direction: card.wind, strength: card.strength ?? 0 }
    : current.wind

  // §5.2.4: a storm at tension 10, or a squall that lands tension at 6+.
  const storm = tension >= STORM_TENSION || (card.squall === true && tension >= SQUALL_TENSION)

  const result: RevealResult = { card, tension, delta, wind, ...(storm ? { storm: true } : {}) }
  if (card.nextHaulDrawPenalty) {
    result.fogPenalty = card.nextHaulDrawPenalty
  }
  return result
}

/** The wind a day starts with: the first forecast card that has one. */
export function initialWind(forecast: Forecast): Wind {
  for (const id of [...forecast.revealed, ...(forecast.faceDown ? [forecast.faceDown] : [])]) {
    const card = WEATHER_CARDS[id]
    if (card?.wind) return { direction: card.wind, strength: card.strength ?? 0 }
  }
  // No forecast card carries a wind. Calm is the only honest answer: the boat
  // waits, which is exactly what §5.3.3 says calm does under sail.
  return { direction: 'calm', strength: 0 }
}

// ---------------------------------------------------------------------------
// Travel (§5.3.3)
// ---------------------------------------------------------------------------

export interface TravelCost {
  blocks: number
  /** Calm costs a block but makes no progress. */
  progress: number
  /** Extra tension from a scirocco return (§5.2.1). */
  tension: number
}

/**
 * Blocks to cover one distance unit under the given wind.
 *
 * §5.3.3: each block reveals a card, which may change the wind for the next
 * unit. So the caller loops, calling this once per unit and revealing in
 * between. That is why this takes a single unit and not a whole leg.
 */
export interface TravelOptions {
  /** The engine is running and has fuel: 1 block per unit, whatever the wind. */
  engine: boolean
  /** The boat can sail at all — sails below 20 mean it cannot (§5.7.3). */
  sailing: boolean
  /**
   * Extra blocks for worn sails, already computed by the caller: sails 40-69
   * cost +1 per 2 units, below 40 +1 per unit (§5.3.3). The accumulator lives
   * in the reducer because it is a per-sortie running total, not a per-unit
   * fact, and this function must stay a pure function of its arguments.
   */
  sailPenaltyBlocks: number
}

export function travelCost(
  wind: Wind,
  direction: TravelDirection,
  opts: TravelOptions,
): TravelCost {
  // Calm: the block is spent waiting and no ground is made.
  if (wind.direction === 'calm' && opts.sailing && !opts.engine) {
    return { blocks: 1, progress: CALM_PROGRESS, tension: 0 }
  }

  let blocks = travelBlocks(direction, wind.direction)

  // §5.3.3: strength 3 costs +1 block per unit, sail or engine.
  if (wind.strength >= 3) blocks += 1

  // Worn sails cost time under sail, never under engine.
  if (opts.sailing && !opts.engine) blocks += opts.sailPenaltyBlocks

  return { blocks, progress: 1, tension: 0 }
}

/**
 * The scirocco return penalty (§5.2.1: +1 tension per return block while
 * scirocco is prevailing). Split out because it applies per BLOCK spent, not
 * per unit travelled, so the reducer adds it as it spends them.
 */
export function returnBlockTension(card: WeatherCard): number {
  return card.wind === 'scirocco' ? (card.returnTension ?? 0) : 0
}

// ---------------------------------------------------------------------------
// Storms (§5.2.4)
// ---------------------------------------------------------------------------

export interface StormDamage {
  /** Total damage after the lighten and escort halvings. */
  total: number
  byComponent: Partial<Record<ComponentId, number>>
}

/**
 * D = 10 + 5 x S (§5.2.4.1), halved by lightening, halved again by an escort,
 * then distributed by wind profile (§5.2.4.4).
 *
 * Component modifiers from §5.7.3 are applied by the caller, not here: this
 * function answers "how much", the reducer answers "to what".
 */
export function stormDamage(input: {
  wind: Wind
  lighten: boolean
  escort: boolean
  duringHaul: boolean
}): StormDamage {
  let d =
    STORM_BALANCE.damageBase +
    STORM_BALANCE.damagePerStrength * (input.wind.direction === 'calm' ? 0 : input.wind.strength)
  if (input.lighten) d = d / 2
  if (input.escort) d = d / 2

  const profile = STORM_PROFILES[input.wind.direction] ?? STORM_PROFILES.calm!
  const byComponent: Partial<Record<ComponentId, number>> = {}

  let assigned = 0
  for (const [component, share] of Object.entries(profile) as Array<
    [ComponentId, number | 'ifHauling']
  >) {
    if (share === 'ifHauling') {
      if (!input.duringHaul) continue
      byComponent.gear = (byComponent.gear ?? 0) + d * 0.3
      assigned += 0.3
      continue
    }
    if (share === 0) continue
    byComponent[component] = (byComponent[component] ?? 0) + d * share
    assigned += share
  }

  // The shares are fractions of D, not amounts, so the unassigned remainder is
  // a fraction of D too. Subtracting 1 here instead of 1 x D would hand the hull
  // a near-copy of the whole storm on top of its own share.
  const dust = d * (1 - assigned)
  if (dust > 0.0001) byComponent.hull = (byComponent.hull ?? 0) + dust

  return { total: d, byComponent }
}

/** §5.2.4.7: a second storm sinks the boat if the hull is already that damaged. */
export function shouldSink(hull: number, hullDamage: number, stormsThisSortie: number): boolean {
  if (stormsThisSortie < 2) return false
  return hull - hullDamage <= STORM_BALANCE.damageBase
}

export function cardOf(id: string): WeatherCard {
  const card = WEATHER_CARDS[id]
  if (!card) throw new Error(`cardOf: unknown weather card "${id}"`)
  return card
}
