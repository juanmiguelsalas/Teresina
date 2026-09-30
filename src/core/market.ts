/**
 * The market (§5.6).
 *
 * Owns the `market` stream. Selling is where a fish stops being a fish and
 * becomes money, so every economy target in §14.3 is downstream of this file:
 * "cautious pays all notes 70-85%" and "the cash gap between cautious and
 * greedy is under 25%" are both statements about prices.
 *
 * The order of the multipliers matters and is not commutative. A crate two days
 * out of the water is already worth less before supply is considered, and
 * §5.6.1 lists them in the order they are meant to be read.
 */
import {
  CATCH as CATCH_TUNING,
  MARKET,
  REPUTATION,
  buyerLimit,
  buyerModifier,
  demand,
  freshness,
} from './balance.js'
import type { Rng } from './rng.js'
import type { BuyerId, EraId, GameState, Season, SpeciesId, StoredCrate } from './types.js'
import { SIZE_VALUE, SPECIES } from './sea/catch.js'

const SPECK = MARKET.roundTo

/** Round to 0.1 coins per crate; §5.6.1 rounds totals to whole coins. */
function roundCrate(value: number): number {
  return Math.round(value / SPECK) * SPECK
}

export function roundTotal(value: number): number {
  return Math.round(value)
}

// ---------------------------------------------------------------------------
// Price (§5.6.1)
// ---------------------------------------------------------------------------

export interface PriceInput {
  species: SpeciesId
  size: 'S' | 'M' | 'L'
  season: Season
  era: EraId
  /** §5.6.3 supply for the species' bank group, from the day's fleet. */
  supply: number
  /** Days since it came out of the water (§5.6.4). */
  daysSinceCatch: number
  iceBox: boolean
  buyer: BuyerId
  /**
   * §5.14's village column: at or below 30 the quay sale reads ×1.1 instead of
   * ×1.25. "Instead of" replaces the premium rather than stacking on it, so
   * the factor scales §5.6.5's ×1.25 down to the cell's ×1.1 and the two
   * factors multiply out to the guide's own numbers.
   */
  village: number
  /**
   * §5.19.5's sack, when the crate is a dredge haul rather than a fish.
   *
   * The clam price is `base × demand × clamSupply` **per sack**: no size
   * multiplier, no season price, and a supply term that is the *fleet's* size
   * rather than the fish supply curve in `supply`. It is captured on landing
   * rather than recomputed here, because the fleet grows across the era and a
   * sack dredged in 1983 was not worth what the same bed is worth in 1989.
   */
  clam?: { sacks: number; pricePerSack: number }
}

export interface PriceBreakdown {
  total: number
  base: number
  size: number
  season: number
  demand: number
  supply: number
  fresh: number
  buyer: number
  village: number
}

/**
 * price = base × sizeMult × seasonPrice × demand × supply × fresh × buyerMod
 *
 * The breakdown is returned rather than just the total because a price nobody
 * can explain is a price nobody can tune: every factor is visible in the report.
 */
export function cratePrice(input: PriceInput): PriceBreakdown {
  const def = SPECIES[input.species]
  if (!def) throw new Error(`cratePrice: unknown species "${input.species}"`)

  // §5.19.5 has its own formula and it is not §5.6.1's: a sack is not a size
  // and a clam bed is not a bank group, so the size multiplier, the season price
  // and the fish supply curve are all absent from the guide's sentence. They
  // are reported as 1 rather than omitted so a breakdown is still the same shape
  // in both branches and nothing downstream has to know which it read.
  if (input.clam) {
    const factors = {
      base: def.baseValue,
      size: 1,
      season: 1,
      demand: demand(input.era, input.season),
      supply: input.clam.pricePerSack,
      fresh: 1,
      buyer: buyerModifier(input.buyer),
      village: input.buyer === 'quay' ? villagePrice(input.village) : 1,
    }
    const raw = factors.supply * factors.buyer * factors.village * input.clam.sacks
    return { total: roundCrate(raw), ...factors }
  }

  const factors = {
    base: def.baseValue,
    size: CATCH_TUNING.sizeValueMultiplier[input.size],
    season: seasonPriceOf(input.species, input.season),
    demand: demand(input.era, input.season),
    supply: input.supply,
    fresh: freshness(input.daysSinceCatch, input.iceBox),
    buyer: buyerModifier(input.buyer),
    village: input.buyer === 'quay' ? villagePrice(input.village) : 1,
  }

  const raw =
    factors.base *
    factors.size *
    factors.season *
    factors.demand *
    factors.supply *
    factors.fresh *
    factors.buyer *
    factors.village

  return { total: roundCrate(raw), ...factors }
}

function seasonPriceOf(species: SpeciesId, season: Season): number {
  const def = SPECIES[species]
  return def.bestSeasons.includes(season)
    ? CATCH_TUNING.seasonPrice.inSeason
    : CATCH_TUNING.seasonPrice.outOfSeason
}

// ---------------------------------------------------------------------------
// Freshness (§5.6.4)
// ---------------------------------------------------------------------------

/** Spoiled crates are discarded at dawn, costing the family a point of morale. */
export function isSpoiled(crate: StoredCrate, today: GameState['date']): boolean {
  return daysSince(crate, today) > MARKET.freshnessSpoiledAt
}

export function daysSince(crate: StoredCrate, today: GameState['date']): number {
  if (
    crate.caughtOn.year === today.year &&
    crate.caughtOn.season === today.season &&
    crate.caughtOn.day === today.day
  ) {
    return 0
  }
  // A crate from a previous chapter-year has been through an interlude; treat
  // it as maximally stale rather than guessing how long the skip was.
  if (crate.caughtOn.year !== today.year) return MARKET.freshnessSpoiledAt + 1
  return 1
}

/** §5.6.4: the pescheria is closed after B7, so a late catch waits for morning. */
export function buyerIsOpen(buyer: BuyerId, beforeMarket: boolean): boolean {
  if (buyer === 'pescheria') return beforeMarket
  return true
}

/**
 * §5.14's village column, read as the price of the quay.
 *
 * "Quay sale ×1.1 instead of ×1.25" at or below 30 is the family selling to
 * neighbours it has fallen out with: the premium was the village doing a
 * favour, and a favour is the first thing an opinion takes back. "Instead of"
 * replaces §5.6.5's premium rather than stacking on top of it — a village
 * factor of the cell's literal ×1.1 would pay a distrusted family 1.375 and
 * make the insult a raise — so the factor is the ratio that makes the buyer
 * and village factors multiply out to the guide's ×1.1, and the breakdown
 * still reads the table's own numbers.
 */
export function villagePrice(villageRep: number): number {
  if (villageRep > REPUTATION.distrustedFloor) return 1
  return MARKET.villageQuayDistrusted / buyerModifier('quay')
}

// ---------------------------------------------------------------------------
// Selling
// ---------------------------------------------------------------------------

export interface SaleLine {
  crateId: string
  buyer: BuyerId
  coins: number
  breakdown: PriceBreakdown
}

export interface SaleResult {
  /** Total cash received, rounded to whole coins (§5.6.1). */
  coins: number
  lines: SaleLine[]
  /** Crates that could not be sold, with why. */
  unsold: Array<{ crateId: string; reason: string }>
  /** Crates discarded as spoiled before the sale. */
  spoiled: string[]
  events: string[]
}

export interface SaleOptions {
  era: EraId
  season: Season
  supply: Record<string, number>
  iceBox: boolean
  beforeMarket: boolean
  villageRep: number
  /** §5.14: the pescheria's opinion of this boat, for the distrusted −5%. */
  pescheriaRep: number
  /** The `market` stream. Unused today; see the note in sellAll. */
  rng: Rng
}

/**
 * Sell everything, cheapest buyer first for the most valuable fish.
 *
 * The guide gives buyers a per-day limit but not a preference rule, and one has
 * to exist or a crate is simply unassigned. The pescheria pays the list price
 * with no limit, the quay pays 25% more for three crates a day, and the
 * trattoria needs village standing — so the policy is: pescheria as the floor,
 * the limited premium buyers filled with the best crates first, remainder back
 * to the pescheria.
 */
export function sellAll(state: GameState, options: SaleOptions): SaleResult {
  const { rng, supply } = options
  const result: SaleResult = { coins: 0, lines: [], unsold: [], spoiled: [], events: [] }

  // Spoiled crates leave before anything is priced.
  const sellable: StoredCrate[] = []
  for (const crate of state.catchStore) {
    if (crate.sold) continue
    if (isSpoiled(crate, state.date)) {
      result.spoiled.push(crate.cardId)
      crate.sold = true
      continue
    }
    sellable.push(crate)
  }
  if (result.spoiled.length > 0) {
    // §5.6.4: a logbook note and family morale -1 for the loss.
    state.family.morale += MARKET.spoiledMorale
    result.events.push('catch_store.spoiled')
  }

  const quota = new Map<BuyerId, number>()
  const remaining = (buyer: BuyerId): number => {
    const limit = buyerLimit(buyer)
    if (limit < 0) return Number.POSITIVE_INFINITY
    const used = quota.get(buyer) ?? 0
    return Math.max(0, limit - used)
  }
  const take = (buyer: BuyerId): void => {
    quota.set(buyer, (quota.get(buyer) ?? 0) + 1)
  }

  const eligible = (buyer: BuyerId, caughtToday: boolean): boolean => {
    if (!buyerIsOpen(buyer, options.beforeMarket || !caughtToday)) return false
    const need = MARKET_MIN_REP[buyer]
    return need === 0 || options.villageRep >= need
  }

  // Price every crate once, per buyer, so the choice below is a comparison of
  // real numbers rather than of buyer multipliers.
  const priced = sellable.map((crate) => {
    const group = SPECIES[crate.species].bank
    // §5.1: the pescheria is closed on a late arrival, so a crate that came in
    // after B7 waits for the next morning. A crate that has been in the store
    // since yesterday is sold at dawn, when the market is open whatever time
    // the boat came in yesterday — gating the whole store on today's arrival
    // would let a catch rot unsold for as long as the boat keeps arriving late.
    const caughtToday = sameDate(crate.caughtOn, state.date)
    const best: { buyer: BuyerId; price: number; breakdown: PriceBreakdown }[] = []
    for (const buyer of ALL_BUYERS) {
      if (!eligible(buyer, caughtToday)) continue
      const breakdown = cratePrice({
        species: crate.species,
        size: crate.size,
        season: options.season,
        era: options.era,
        supply: supply[group] ?? 1,
        daysSinceCatch: daysSince(crate, state.date),
        iceBox: options.iceBox,
        buyer,
        village: options.villageRep,
        clam: crate.clam,
      })
      best.push({ buyer, price: breakdown.total, breakdown })
    }
    return { crate, best }
  })

  // Most valuable first, so the scarce premium buyers go to the fish that earns
  // the most from them rather than to whatever the list happened to return.
  priced.sort((a, b) => valueOf(b.crate) - valueOf(a.crate))

  for (const { crate, best } of priced) {
    let placed = false
    for (const option of best) {
      if (remaining(option.buyer) < 1) continue
      // §5.14's distrusted cells, priced where the guide words them: the
      // pescheria's −5% is a shave applied after the formula, the village's
      // quay ×1.1 is a factor inside it. Every other buyer pays the list.
      const standing =
        option.buyer === 'pescheria' ? pescheriaPriceModifier(options.pescheriaRep) : 1
      const paid = option.buyer === 'pescheria' ? roundCrate(option.price * standing) : option.price
      // A buyer at the list price is not worth more than a premium buyer
      // further down the list, but a premium buyer that cannot be used is.
      take(option.buyer)
      crate.sold = true
      result.lines.push({
        crateId: crate.cardId,
        buyer: option.buyer,
        coins: paid,
        breakdown: option.breakdown,
      })
      result.coins += paid
      placed = true
      break
    }
    if (!placed) {
      result.unsold.push({
        crateId: crate.cardId,
        reason: caughtTodayReason(crate, state, options.beforeMarket),
      })
    }
  }

  // §5.6 has no stochastic sale, so the generator is accepted for signature
  // symmetry with the other phases and left unused. Recorded here rather than
  // in the signature as `_rng` so a future stochastic rule has an obvious home.
  void rng
  result.coins = roundTotal(result.coins)
  // The sale is the transaction, so this is where the money arrives. A caller
  // that only reads `result.coins` has earned a number, not a living.
  state.cash += result.coins
  return result
}

function valueOf(crate: StoredCrate): number {
  // A sack is not a size, so the size multiplier would rank a dredge day by a
  // factor of 3 it never had. §5.19.5's own total is what the crate is worth.
  if (crate.clam) return crate.clam.sacks * crate.clam.pricePerSack
  return crate.value * (SIZE_VALUE[crate.size] ?? 1)
}

function sameDate(a: GameState['date'], b: GameState['date']): boolean {
  return a.year === b.year && a.season === b.season && a.day === b.day
}

/** Why a crate went unsold, in words a report can use. */
function caughtTodayReason(crate: StoredCrate, state: GameState, beforeMarket: boolean): string {
  if (sameDate(crate.caughtOn, state.date) && !beforeMarket) {
    return 'pescheria closed: the boat came in after B7'
  }
  return 'no buyer available'
}

// ---------------------------------------------------------------------------

const ALL_BUYERS: BuyerId[] = ['pescheria', 'quay', 'trattoria', 'hotel', 'wholesaler']

/** §5.6.5: the trattoria only deals with a village that trusts it. */
const MARKET_MIN_REP: Record<BuyerId, number> = {
  pescheria: 0,
  quay: 0,
  trattoria: 40,
  hotel: 0,
  wholesaler: 0,
}

/**
 * §5.14's pescheria column, read as the price of the counter.
 *
 * "−5% price" at or below 30 is not a discount the counter grants, it is the
 * price the counter pays a family it has stopped trusting — the few coins the
 * master shaves off the list because the family's word no longer covers a
 * crate. It is applied after the formula, so it can never disguise itself as
 * one of §5.6.1's factors: a crate priced by `cratePrice` reads the table, and
 * the standing reads the family.
 */
export function pescheriaPriceModifier(pescheriaRep: number): number {
  return pescheriaRep <= REPUTATION.distrustedFloor ? 1 + MARKET.pescheriaDistrustedPrice : 1
}

export { CATCH_TUNING }
