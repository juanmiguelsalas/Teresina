/**
 * The bots of §14.1.
 *
 * A bot is a decision function, not a set of magic numbers scattered through the
 * rules. Each one is expressed as settings on the same decision surface — how
 * hard to push tension, how to treat small fish, which zone to work — so that
 * the difference between "cautious" and "greedy" is readable in one line rather
 * than inferred from two hundred branches.
 *
 * The strategies are verbatim from §14.1:
 *
 *   Cautious        goes out if visible forecast tension <= 3; returns at
 *                    tension >= 6 or hold full; releases all S cards
 *   Greedy          goes out unless visible tension >= 6; hauls until hold full
 *                    or tension >= 9; keeps everything
 *   Traditionalist  cautious, plus never modern options
 *   Random          random legal actions, for crash testing
 *   Pro             greedy expected value with a risk cap, to find dominant
 *                    strategies
 *
 * Note what a bot cannot yet do. Traditionalist's "traditional repairs when
 * cash allows" and Greedy's "quick repairs" need the squero (§5.8), which does
 * not exist. Those settings are carried here and read as "no repair" until the
 * squero lands, so that adding it later is filling in a declared hole rather
 * than changing a bot's character.
 */
import type { Rng } from '../rng.js'
import {
  BLOCKS_PER_DAY,
  ENGINE_PER_UNIT,
  FUEL_PER_BLOCK,
  MIN_FISHING_BLOCKS,
  PAIR_DAYS_PER_WEEK,
  PAIR_FARTHEST,
  PARTNERSHIP_TO_OFFER,
  TRAVEL_OUT_PER_UNIT,
  WORST_BLOCKS_PER_UNIT,
  holdCapacity,
} from '../balance.js'
import type { Action, CatchCard, GameState, SeizureLoss, ZoneId } from '../types.js'
import { ZONES, hullPenalty } from '../sea/catch.js'
import { travelCost, WEATHER_CARDS } from '../sea/weather.js'

export type BotId = 'cautious' | 'greedy' | 'traditionalist' | 'random' | 'pro'

export const BOT_IDS: BotId[] = ['cautious', 'greedy', 'traditionalist', 'random', 'pro']

/**
 * The decision surface. Every number here is a strategy parameter, not a rule:
 * the rules are in balance.json and none of them is overridable from here.
 */
export interface BotProfile {
  /** Visible forecast tension above which the bot stays ashore. */
  sailIfVisibleTensionBelow: number
  /** Tension at which the boat turns for home. */
  turnBackAtTension: number
  /** Releases every small fish (§5.4.3). */
  releasesSmallFish: boolean
  /** Keeps small fish. Mutually exclusive with the above. */
  keepsSmallFish: boolean
  /** Only ever goes to the close zone. */
  cautiousZone: boolean
  /** Hauls until the hold is full rather than until the look-ahead says no. */
  fillsTheHold: boolean
  /** §5.8: quick repairs when cash allows. Not yet reachable. */
  quickRepairs: boolean
  /** §5.7.4: refuses fiberglass, synthetic sails and modern replacements. */
  refusesModern: boolean
  /** Probability of a random legal action instead of a considered one. */
  chaos: number
  /** Extra blocks of margin kept in hand on the way home. */
  homeMargin: number
  /**
   * Seasons of living costs the bot refuses to spend at the yard.
   *
   * Not a flourish: §5.12.3 charges living costs before the cambiali, so a
   * household that hands its last coin to the master arrives at the settlement
   * unable to pay either, takes a strike, and compounds the interest on a note
   * it was already behind on. A reserve is what a player does without thinking
   * and what a bot has to be told.
   */
  cashReserveSeasons: number
  /**
   * §5.10: fish with Tonino when the ground is `mezzo` or `largo`.
   *
   * Not a flavour switch. The shared hold is the only reason the far ground is
   * reachable inside a day, so a bot that never pairs never measures the two
   * thirds of the sea the guide transcribes in §5.3.2.
   */
  pairsWithTonino: boolean
  /**
   * §5.19.3's sieve, the one choice Era IV gives a family on every haul.
   *
   * `strict` returns the undersized and costs the bed only what it keeps;
   * `loose` keeps all of them and costs the bed half as much again. It is a
   * profile field rather than a rule because it is the whole of §14.3's Era IV
   * pair: "greedy: at least one bed collapsed" and "cautious with strict sieve:
   * at least one bed collapsed" name two policies, and a band that measured
   * the sea under a single sieve would be measuring neither of them.
   */
  sieve: 'strict' | 'loose'
  /**
   * §5.12.4's seizure: which of the three prices this family pays.
   *
   * The guide's three are not equal in what they cost, and the difference is
   * the whole of the field. Losing the heirloom costs a thing the boat is named
   * for; losing the festival costs next year's; losing the gear costs the
   * ability to fish at all, which is unrecoverable for a family with no coins
   * and no credit left. So this is a policy and not a constant: a family that
   * has kept the plate its whole life gives up the festival, and only a family
   * that is already out of options is left holding the gear.
   */
  seizureLoss: SeizureLoss
}

export const PROFILES: Record<BotId, BotProfile> = {
  cautious: {
    sailIfVisibleTensionBelow: 3,
    turnBackAtTension: 6,
    releasesSmallFish: true,
    keepsSmallFish: false,
    cautiousZone: true,
    fillsTheHold: false,
    quickRepairs: false,
    refusesModern: false,
    chaos: 0,
    homeMargin: 2,
    cashReserveSeasons: 2,
    pairsWithTonino: false,
    sieve: 'strict',
    seizureLoss: 'heirloom',
  },
  greedy: {
    sailIfVisibleTensionBelow: 6,
    turnBackAtTension: 9,
    releasesSmallFish: false,
    keepsSmallFish: true,
    cautiousZone: false,
    fillsTheHold: true,
    quickRepairs: true,
    refusesModern: false,
    chaos: 0,
    homeMargin: 0,
    cashReserveSeasons: 1,
    pairsWithTonino: true,
    sieve: 'loose',
    // The one bot that will take the gear. §5.12.4's three prices are a menu
    // and greedy is the household that orders the destructive one, which is
    // what §14.1's "hauls until hold full" is asking of it in every other
    // column too. It is also the only policy under which the gear branch is
    // ever exercised, so a band that reads it is reading a real run.
    seizureLoss: 'gear',
  },
  traditionalist: {
    sailIfVisibleTensionBelow: 3,
    turnBackAtTension: 6,
    releasesSmallFish: true,
    keepsSmallFish: false,
    cautiousZone: true,
    fillsTheHold: false,
    quickRepairs: false,
    refusesModern: true,
    chaos: 0,
    homeMargin: 2,
    cashReserveSeasons: 2,
    pairsWithTonino: false,
    sieve: 'strict',
    seizureLoss: 'heirloom',
  },
  random: {
    sailIfVisibleTensionBelow: 99,
    turnBackAtTension: 99,
    releasesSmallFish: false,
    keepsSmallFish: false,
    cautiousZone: false,
    fillsTheHold: false,
    quickRepairs: false,
    refusesModern: false,
    chaos: 1,
    homeMargin: 0,
    cashReserveSeasons: 1,
    pairsWithTonino: true,
    sieve: 'loose',
    seizureLoss: 'festival',
  },
  pro: {
    sailIfVisibleTensionBelow: 5,
    turnBackAtTension: 8,
    releasesSmallFish: true,
    keepsSmallFish: false,
    cautiousZone: false,
    fillsTheHold: false,
    quickRepairs: false,
    refusesModern: false,
    chaos: 0,
    homeMargin: 1,
    cashReserveSeasons: 2,
    pairsWithTonino: true,
    sieve: 'loose',
    seizureLoss: 'festival',
  },
}

// ---------------------------------------------------------------------------
// Dawn: should the boat go out at all?
// ---------------------------------------------------------------------------

/**
 * §14.1 "goes out if visible forecast tension <= N".
 *
 * Read from the FORECAST, not the true day: a bot that could see the hidden
 * card would be measuring the design rather than playing it. The forecast is
 * what the player gets, so it is what the bot gets.
 */
export function shouldSail(view: BotView): boolean {
  const { profile, rng, visibleTension, state } = view
  if (profile.chaos > 0 && rng.chance(profile.chaos)) return rng.chance(0.5)

  // §5.7.3: gear 0 cannot haul. A boat that went out on it pays provisions and
  // risks the hull for a hold of nothing, so it stays. The yard has already had
  // its chance this morning — visitSquero runs before this — so a bot here with
  // a dead net has no way to fix it today, not one it declined to take.
  if ((state.boat.condition.gear ?? 0) <= 0) return false

  if (visibleTension !== null && visibleTension >= profile.sailIfVisibleTensionBelow) {
    return false
  }
  return true
}

// ---------------------------------------------------------------------------
// At sea
// ---------------------------------------------------------------------------

export interface BotView {
  state: GameState
  profile: BotProfile
  rng: Rng
  /** The day's fleet signal, which the bot reads the way a player would. */
  fleetRatio: number
  /**
   * Tension of the cards the player was shown, or null before dawn.
   *
   * Passed rather than read off state because a bot that could see the hidden
   * forecast card would be measuring the design instead of playing it. The bot
   * gets exactly what the player gets.
   */
  visibleTension: number | null
}

/** The tension of the forecast the player is shown, or null before dawn. */
export function visibleForecastTension(forecast: { revealed: string[] }): number | null {
  return forecast.revealed.reduce((sum, id) => sum + (TENSION_OF[id] ?? 0), 0)
}

const TENSION_OF: Record<string, number> = Object.fromEntries(
  Object.entries(WEATHER_CARDS).map(([id, card]) => [id, card.tension]),
)

/** The next action, or null when the bot is done for the day. */
export function nextAction(view: BotView): Action | null {
  const { state, profile, rng } = view
  const sortie = state.sortie
  if (!sortie) return null
  if (sortie.phase === 'arrived' || sortie.phase === 'sunk' || sortie.phase === 'stranded') {
    return null
  }

  if (sortie.pendingStorm) {
    return { type: 'STORM_CHOICE', lighten: shouldLighten(view) }
  }

  if (sortie.phase === 'outbound' || sortie.phase === 'return') return null

  if (sortie.currentHaul && sortie.currentHaul.length > 0) {
    return { type: 'SELECT_CATCH', keep: chooseKeep(view) }
  }

  if (sortie.phase !== 'fishing') return { type: 'RETURN' }

  // §5.19.3's sieve, answered before anything else: a haul on a bed is only
  // half a haul, and the profile's disposition is the whole of the choice.
  if (sortie.pendingSieve) return { type: 'SIEVE', choice: profile.sieve }

  // §14.1 "Random: random legal actions". Choosing only whether to go out and
  // then playing carefully is not a random bot, and it is not a fuzzer: the
  // point of this profile is to reach the rules the other four never touch.
  if (profile.chaos > 0 && rng.chance(profile.chaos)) {
    const legal = legalAtSeaActions(view)
    if (legal.length > 0) return rng.pick(legal)
  }

  if (mustReturn(view)) return { type: 'RETURN' }
  return { type: 'HAUL' }
}

/**
 * Every action the boat may legally take right now, so a random bot picks from
 * the rules rather than from a wish list. An action absent from this list is one
 * `seaStep` would reject, and a rejected action ends the bot's day.
 */
function legalAtSeaActions(view: BotView): Action[] {
  const { state } = view
  const sortie = state.sortie!
  const legal: Action[] = [{ type: 'RETURN' }]

  // HAUL is not always available: a storm closes fishing for the rest of the
  // sortie (§5.2.4.6) and a net at 0 cannot pull (§5.7.3). Offering it anyway
  // ends the day on a thrown error, which is the bot's bug and not the rules'.
  const canHaul = !sortie.noMoreHauls && (state.boat.condition.gear ?? 0) > 0
  if (canHaul) legal.push({ type: 'HAUL' })

  // §5.19.3's sieve is the only legal action while a bed haul waits on it, and
  // the fuzzer has to be able to reach it or the loose branch is never tested.
  if (sortie.pendingSieve)
    legal.push({ type: 'SIEVE', choice: 'strict' }, { type: 'SIEVE', choice: 'loose' })

  // Moving is only meaningful between zones the boat can actually work.
  for (const zone of Object.keys(ZONES) as ZoneId[]) {
    const def = ZONES[zone]
    if (!def || def.bed) continue
    if (zone === sortie.zone) continue
    legal.push({ type: 'MOVE_ZONE', zone })
  }
  return legal
}

/**
 * §5.2.4.2: lightening throws half the crates to halve the damage. It costs
 * the catch, so the bot only does it when the boat is carrying enough that the
 * gear and sails are worth more than the fish.
 */
function shouldLighten(view: BotView): boolean {
  const hold = view.state.sortie?.hold ?? []
  if (hold.length === 0) return false
  const value = hold.reduce((sum, c) => sum + c.value, 0)
  return value >= 20
}

function mustReturn(view: BotView): boolean {
  const { state, profile } = view
  const sortie = state.sortie!
  if (sortie.noMoreHauls) return true
  if (sortie.tension >= profile.turnBackAtTension) return true
  if (sortie.stamina <= 1) return true
  if ((state.boat.condition.gear ?? 0) <= 0) return true
  if (holdIsFull(state)) return true
  if (sortie.block + blocksHome(state, profile) > BLOCKS_PER_DAY) return true
  return false
}

function holdIsFull(state: GameState): boolean {
  const sortie = state.sortie!
  // §5.19.3's dredge hold is in sacks, not cards, so a boat on a bed measures
  // its own hold in the unit the hold is actually filled in. Reading the crate
  // count on a dredge day would report a full boat as an empty one and the
  // bot would keep dredging until the ground was gone.
  const laden = sortie.sacks ?? sortie.hold.length
  if (laden === 0) return false
  const capacity = capacityOf(state)
  const { hold: penalty } = hullPenalty(state.boat.condition.hull ?? 100)
  return laden >= capacity - penalty
}

function capacityOf(state: GameState): number {
  return holdCapacity(state.era, state.boat.gearType === 'dredge')
}

/**
 * How many blocks the run home is likely to take, plus the bot's own margin.
 *
 * This is the *expected* cost from the wind in hand, because by the time the
 * turn is being considered the boat is at sea and the day has been revealed to
 * it. Pessimism belongs one level up, in `chooseZone`: a zone is chosen at dawn
 * against a forecast that hides half the day, so the zone has to survive the
 * dearest return the day can spring, while the turn only has to survive the
 * one it is actually sailing in.
 *
 * `homeMargin` is the strategy knob. A bot that wants to fish right up to the
 * wire says so there, and is the bot that ends up at sea after B7.
 */
export function blocksHome(state: GameState, profile: BotProfile): number {
  const sortie = state.sortie
  if (!sortie) return 0
  const perUnit = travelCost(sortie.prevailingWind, 'back', {
    engine: false,
    sailing: true,
    sailPenaltyBlocks: 0,
  }).blocks
  return sortie.distanceFromPort * perUnit + profile.homeMargin
}

/**
 * How many fuel blocks to buy for a sortie, and whether to run the engine at all.
 *
 * §5.16 lets the player "sail instead when wind allows, to save fuel", which is
 * the whole tension in the rule: the engine is 1 block a unit whatever the wind,
 * but it costs 1 coin a block and it wears. Running it on a maestrale day
 * spends fuel to do what the sails were already doing.
 *
 * So the engine is bought for the return leg, where the wind is the unknown,
 * and not for the run out, where the bot can read the forecast. That is the
 * same asymmetry as `dayHoldsRoundTrip`, and for the same reason: the forecast
 * describes the start of the day, not the trip home.
 */
export function fuelToBuy(view: BotView, zone: ZoneId): number {
  const state = view.state
  if (!state.boat.hasEngine) return 0
  const distance = ZONES[zone]?.distance ?? 1
  // Enough to get home under engine (1 a unit, §5.16), which is the leg the
  // forecast cannot vouch for. Out is under sail, which is free.
  return distance * FUEL_PER_BLOCK
}

/**
 * The dearest a return block can be: a garbino (2 a unit) at strength 3 (+1).
 * A zone that cannot be afforded home at this rate is not a bolder option, it
 * is the one that ends the day at sea.
 * Read from balance.json (travel.worstBlocksPerUnit) per §14.4.
 */

/** Which of the drawn cards to keep. Small fish first when the bot releases. */
export function chooseKeep(view: BotView): string[] {
  const { state, profile } = view
  const hauled = state.sortie?.currentHaul ?? []
  const capacity = capacityOf(state)
  const { hold: penalty } = hullPenalty(state.boat.condition.hull ?? 100)
  const already = state.sortie?.hold.length ?? 0
  const room = Math.max(0, capacity - penalty - already)

  const fish = hauled.filter((h) => h.card.kind === 'fish')
  if (profile.releasesSmallFish) {
    // §5.4.3: a released small fish is worth +0.3 to its ground, which is more
    // than the coins are worth. The value order then ignores S entirely.
    return [...fish]
      .filter((h) => h.card.kind === 'fish' && h.card.size !== 'S')
      .sort((a, b) => crateValue(b) - crateValue(a))
      .slice(0, room)
      .map((h) => h.cardId)
  }
  return [...fish]
    .sort((a, b) => crateValue(b) - crateValue(a))
    .slice(0, room)
    .map((h) => h.cardId)
}

const SIZE_WORTH: Record<string, number> = { S: 1, M: 3, L: 6 }

function crateValue(hauled: { card: CatchCard }): number {
  if (hauled.card.kind !== 'fish') return 0
  return SIZE_WORTH[hauled.card.size] ?? 1
}

/**
 * The zone a bot would choose given the day's conditions.
 *
 * The test is whether the day can hold the round trip and still leave time to
 * fish: out, at least a couple of hauls, and home. A zone that fails it is not
 * a bolder option, it is the one that ends the day at sea.
 */
export function chooseZone(view: BotView, options: ZoneId[]): ZoneId {
  const { profile, rng, state } = view
  const dredging = state.boat.gearType === 'dredge'
  const reachable = options.filter((z) => {
    const def = ZONES[z]
    if (!def) return false
    // §5.19.1 made the dredge mandatory and §6.4 says the nets are gone, so a
    // bed is reachable exactly when the boat is a dredge. Before this, every bed
    // was excluded unconditionally and Era IV sailed 6 days in seven years to
    // fish a bank the guide had already emptied.
    if (def.bed) return dredging
    if (dredging) return false
    return profile.cautiousZone ? def.distance === 1 : true
  })
  if (reachable.length === 0) return options[0] ?? 'sotto_costa'

  // `cautiousZone` is "only ever goes to the close zone", and on a dredge the
  // close ground is the distance-1 bed, not `sotto_costa` — which by then has no
  // clams in it at all.
  if (profile.cautiousZone) {
    const close = reachable.filter((z) => ZONES[z]!.distance === 1)
    return close[0] ?? reachable[0]!
  }
  if (profile.chaos > 0 && rng.chance(profile.chaos)) return rng.pick(reachable)

  // A calm day is worth walking out for, a fleet day is worth staying in: the
  // fleet signal is the only read on how many boats will be selling over the
  // same ground, and a low one means the catch is worth more.
  //
  // `pairPossible` relaxes only the *value* of going, never the cost: the trip
  // home costs what it costs with a second boat aboard, so `dayHoldsRoundTrip`
  // still says no to a crossing a sail-only boat cannot afford. What the pair
  // changes is that the crossing is worth making when it is made — a shared
  // hold of 20 (§5.10) against a day that leaves two or four blocks of fishing.
  const appetite = view.fleetRatio
  const pairPossible = profile.pairsWithTonino
  let best = reachable[0]!
  for (const zone of reachable) {
    const distance = ZONES[zone]!.distance
    const affordable =
      dayHoldsRoundTrip(zone, view.state.boat.hasEngine) ||
      (pairPossible && distance === PAIR_FARTHEST)
    if (affordable && appetite * 3 >= distance) best = zone
  }
  return best
}

/**
 * §5.10: whether the boat goes out as a pair, given the zone it is heading for.
 *
 * The guide's conditions, all of them load-bearing:
 *
 * - `mezzo` or `largo` only. Pairing inshore is not offered: the close water
 *   fills a 10-crate hold from a one-unit crossing, and §5.10's terms are the
 *   price of reaching the far ground.
 * - Era I–II. §5.10 is titled "The partner boat (Era I–II)" and `prepSortie`
 *   throws past that, so a bot that sailed on would end its day on an illegal
 *   action rather than on a catch.
 * - Partnership >= 40, which is the "offered at dawn" threshold. It starts at
 *   60 and the campaign is 3 years of Era I, so this is a gate that stays open;
 *   it is checked because §5.10 says it and because a break-up at 20 is one
 *   bad season away.
 * - Up to 2 pair days a week. §5.1 makes the day 6 days in most seasons and 4
 *   in winter, so "a week" is the campaign's own `dayIndex` week and not a
 *   calendar one the bot could otherwise read off the date.
 */
export function shouldPair(view: BotView, zone: ZoneId, weekPairDays: number): boolean {
  if (!view.profile.pairsWithTonino) return false
  // §5.10's break-up: after e1_tonino_leaves there is no *Assunta* to pair
  // with until e1_tonino_reconcile clears the flag. Reading the partnership
  // number alone would let the pair days continue through a break-up the
  // event table has already played.
  if (view.state.flags.toninoLeft === true) return false
  if (weekPairDays >= PAIR_DAYS_PER_WEEK) return false
  if ((view.state.partnership ?? 0) < PARTNERSHIP_TO_OFFER) return false
  if (view.state.era !== 'prologue' && view.state.era !== 'e1' && view.state.era !== 'e2') {
    return false
  }
  return (ZONES[zone]?.distance ?? 0) >= 2
}

/**
 * Whether one day can hold the round trip to `zone` and still leave time to
 * fish.
 *
 * The trip is budgeted at the dearest crossing the wind table allows: a garbino
 * at strength 3, three blocks a unit home, against the cheap direction out. That
 * asymmetry is deliberate and it is the honest reading. The bot is choosing a
 * zone at dawn against a day it cannot see — §4.2 shows it the top of the deck
 * and the run home happens at the end of it, on cards that were never revealed
 * — so the plan has to survive the weather the day might spring, not the one it
 * hopes for. Budgeting on the forecast instead was tried and measured: it opens
 * the far ground on exactly the days whose weather is worsening, and it halves
 * the days sailed while tripling the sinkings — the run is in `BALANCE_LOG.md`,
 * "Measured and reverted: budgeting the crossing on the forecast".
 *
 * The consequence is that only `sotto_costa` clears this on a sail-only boat,
 * which is a real constraint of §5.1 and §5.3.3 rather than a tuning knob, and
 * the reason §5.10's shared hold is the design's own answer to it.
 */
function dayHoldsRoundTrip(zone: ZoneId, hasEngine: boolean): boolean {
  const distance = ZONES[zone]?.distance ?? 1
  // Out is the cheap direction and home is the dear one, so the return rate is
  // what the plan has to survive.
  //
  // §5.16: under engine the return is 1 block a unit whatever the wind, calm
  // included. That is the design's own answer to the far ground, and the reason
  // the filter has a second form: at 1 a unit, largo is 3 out + 2 to fish + 3
  // home = 8, which fits the day exactly. At the sail rate it is 14 and no day
  // is long enough. The engine does not make the far ground safe, it makes it
  // possible, and it costs 1 coin a block to run.
  const back = hasEngine ? ENGINE_PER_UNIT : WORST_BLOCKS_PER_UNIT
  return distance * TRAVEL_OUT_PER_UNIT + MIN_FISHING_BLOCKS + distance * back <= BLOCKS_PER_DAY
}
