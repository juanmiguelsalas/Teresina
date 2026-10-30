/**
 * The balance file, loaded once.
 *
 * §14.4: "Change numbers only in balance.json." §15.2 makes "all numbers in
 * balance.json" an exit criterion for every layer. This module is the only
 * place that file is read, so a rule that reaches around it and hard-codes a
 * coefficient is visible in review rather than invisible at runtime.
 *
 * Content is deliberately not here. Which weather cards exist, which species
 * live in which zone, the composition of a season deck: that is the guide's
 * tables, transcribed, and it lives in content/rules/. What lives here is the
 * part you tune.
 */
import balance from '../../balance.json' with { type: 'json' }
/** JSON import inference is incomplete for large files; assert as any to access all properties. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const balanceAny: any = balance
import type {
  BankGroup,
  CatchSize,
  ComponentId,
  EraId,
  HiComponent,
  Season,
  WindDirection,
} from './types.js'

export const BALANCE = balanceAny

// ---------------------------------------------------------------------------
// Typed views
//
// The JSON is the source of truth, so these are assertions about its shape
// rather than redefinitions of it. Casting through `unknown` is deliberate: it
// keeps one copy of every number while still giving call sites a named type.
// ---------------------------------------------------------------------------

export interface BandedRule {
  minCondition: number
  [key: string]: number
}

/**
 * A banded table keyed on `minHealth` rather than `minCondition`, because the
 * size distribution is read from a bank group's health and everything else is
 * read from a component's condition. Same descending-band rule, different
 * column name, and conflating them would make one of the two unreadable.
 */
export interface HealthBand {
  minHealth: number
  [key: string]: number
}

export const DAY = balance.day
export const SEASON = balance.season
export const STORM = balance.storm
export const TRAVEL = balance.travel
export const CATCH = balance.catch
export const ZONE_TUNING = balance.zones
export const STAMINA = balance.stamina
export const PROVISIONS = balance.provisions
export const FLEET = balance.fleet

/**
 * §5.9.3: what a sortie is worth to the fleet's memory of you, and what the
 * world forgets by the end of a season.
 *
 * The multiplier on fleet reputation gains lives in `REPUTATION` and reads this
 * number, so the two sections are one system: recognition is the lever, fleet
 * reputation is what it moves.
 */
export const RECOGNITION = BALANCE.recognition

/**
 * §5.14 and §5.5.3: how the fleet's opinion of one boat moves over a season.
 *
 * The guide tabulates the thresholds (70 respected, 30 distrusted) and the
 * effects of each, and says at §5.9.3 that recognition multiplies "fleet
 * reputation gains" - so it knows gains exist without saying what produces one.
 * This is that half, and it is built from the two connections the guide does
 * draw: an escort of §5.2.4.3, which is the fleet choosing to sail with this
 * boat, and the release share of §5.5.3, which is the behaviour §5.5.3 says
 * the fleet adopts.
 */
export const REPUTATION = BALANCE.reputation

export const MARKET = BALANCE.market
export const ECONOMY = balance.economy
export const BANK = BALANCE.bank
export const OSTERIA = BALANCE.osteria
export const MARKET_SUPPLY = BALANCE.market
export const CANAL = BALANCE.canal
export const SORTIE = BALANCE.sortie
export const BOAT = BALANCE.boat
export const LIMITS = BALANCE.limits
export const TARGETS = BALANCE.targets
export const SQUERO = BALANCE.squero
export const ENGINE = BALANCE.engine
export const ERA1 = BALANCE.era1
/** §6.1 seeds the notes from Summer 1948; the JSON cannot narrow a string literal on its own. */
export const FIRST_DUE_SEASON: Season = BALANCE.era1.notes.firstDue as Season

/**
 * §9.4's `e1_tonino_loan`: "repaid next season 80% chance".
 *
 * The only number of that event the table cannot hold. The 20 and the ±5 are
 * effects, and effects are data; a probability the campaign has to roll at the
 * settlement is a rule, and rules live here.
 */
export const TONINO_REPAY_CHANCE: number = BALANCE.era1.tonino.repayChance

/**
 * §5.3.5's hired hand: a wage a sortie, not a purchase.
 *
 * `hiredSailorPerSortie` was in this file from the start and read by nobody,
 * which is worse than a number that is absent: it reads as a lever and turning
 * it did nothing. `paySortieCosts` reads it now, for every crew member the
 * table marked as hired.
 */
export const HIRED_SAILOR_PER_SORTIE = BALANCE.economy.hiredSailorPerSortie

/**
 * §5.3.5's wage for one hired hand on one sortie of this era.
 *
 * The table has a row per era and none for the prologue, which is the tutorial
 * and sails with the family: a zero there is the reading, not a fallback onto
 * another era's price. Anything else would invent a wage the guide never wrote.
 */
export const hiredSailorWage = (era: EraId): number =>
  (HIRED_SAILOR_PER_SORTIE as Record<string, number | undefined>)[era] ?? 0

/**
 * §5.12's cosmetic Lire conversion: how many lire one coin is worth in an era.
 *
 * Coins keep constant purchasing power across eras; the lire rate is the
 * display-only ratio that makes a price read like the year it is set in
 * (500 in 1948, 4000 by 1983). It was in the balance file from the start and
 * read by nobody, so the UI carried a hard-coded 500 that was wrong from Era II
 * on. The prologue and epilogue have no row and take Era I's.
 */
export const lireRate = (era: EraId): number => {
  const table = BALANCE.economy.lireRate as Record<string, number | undefined>
  return table[era] ?? table.e1 ?? 500
}

/**
 * §6, the era table: which eras a campaign can cross, what year each opens in,
 * how many of its years a run plays, and what comes after it.
 *
 * `order` is the crossing order and `next` is the edge, and they are two
 * statements about the same thing. They exist separately because a run needs
 * the order (era 3 after era 2) and a handover needs the edge (era 2 followed
 * by era 3), and a table that only had one of them would make the other a
 * search. `rules:check` fails if they disagree.
 */
export const ERAS = BALANCE.eras
export const ERA_ORDER: readonly EraId[] = BALANCE.eras.order as EraId[]
export const ERA2 = BALANCE.era2
export const ERA3 = BALANCE.era3

/**
 * §5.17, the tourist quay: the ride fare per era, how many visitors a day
 * offers, how far apart their cards sit, and the rides §9.3's Tourist Tales
 * takes to learn.
 *
 * `fareCoins` doubles as the desk's door — a row of 0 is an era that charters
 * no boat at all — which is why `rules:check` insists the table has a row for
 * every era: a missing one would read as "this era has no tourism" instead of
 * as a table that was left half-written.
 */
export const TOURISM = BALANCE.tourism

/** §6: the year an era opens in, which is also where a run of it starts. */
export const eraStartYear = (era: EraId): number => {
  const row = (ERAS as unknown as Record<string, { startYear: number } | undefined>)[era]
  return row?.startYear ?? EPOCH_YEAR
}

/** §6: how many chapter-years of an era a campaign plays before handing over. */
export const eraYears = (era: EraId): number => {
  const row = (ERAS as unknown as Record<string, { years: number } | undefined>)[era]
  return row?.years ?? 0
}

/**
 * §6's chapter-years for an era, in play order.
 *
 * §6 writes them in each era's own heading — §6.1 "1948, 1952, 1956" — and
 * `years` has always been their count. This is the list they were counted
 * without, and it is the difference between a run that reaches the years §9.4's
 * chapter tables are dated to and one that plays the right number of seasons on
 * the wrong calendar.
 *
 * An era with no list (the epilogue, §7, which the guide gives a single year)
 * plays `startYear` alone, which is what a span of one means.
 */
export const eraChapterYears = (era: EraId): readonly number[] => {
  const row = (ERAS as unknown as Record<string, { chapterYears?: number[] } | undefined>)[era]
  const years = row?.chapterYears
  return years && years.length > 0 ? years : [eraStartYear(era)]
}

/**
 * The chapter-years a run of `count` of them actually plays.
 *
 * `years` in the era table is how many chapter-years the era has, and a
 * campaign's own `years` is how many of them this run asked for: `years: 1`
 * plays 1948 alone, `years: 3` plays §6.1's whole era. The span then follows
 * the list, so it is the calendar that decides how many seasons there are.
 */
export const eraChapterYearSpan = (era: EraId, chapterYears: number): readonly number[] =>
  eraChapterYears(era).slice(0, Math.max(1, chapterYears))

/** The last calendar year of a run of `count` chapter-years of this era. */
export const eraEndYear = (era: EraId, chapterYears: number): number => {
  const span = eraChapterYearSpan(era, chapterYears)
  return span[span.length - 1] ?? eraStartYear(era)
}

/** How many calendar years a run of `count` chapter-years occupies. */
export const eraSpanYears = (era: EraId, chapterYears: number): number => {
  const span = eraChapterYearSpan(era, chapterYears)
  return span[span.length - 1]! - span[0]! + 1
}

/**
 * Is this year one of the era's chapter-years, or one of the interludes §4.6
 * auto-simulates?
 *
 * The mark is the whole of what an auto-sim is in this design: the bot fishes
 * an interlude exactly as it fishes a chapter-year, because §6.1's interlude
 * is a summary of a household that kept working rather than a pause. What the
 * mark changes is what a save shows and what a promise is read against — §6.1's
 * `p1_pay_for_her` is "all 10 boat notes paid", and notes do not mature in
 * years a run skipped.
 */
export const isChapterYear = (era: EraId, year: number, chapterYears: number): boolean =>
  eraChapterYearSpan(era, chapterYears).includes(year)

/** §6: the era after this one, or null at the end of the table. */
export const nextEra = (era: EraId): EraId | null => {
  const row = (ERAS as unknown as Record<string, { next?: string } | undefined>)[era]
  return (row?.next as EraId | undefined) ?? null
}

/** §5.16: 1 coin a block at sea with the engine running. */
export const FUEL_PER_BLOCK: number = BALANCE.engine.fuelPerBlock

/**
 * §5.7.4: "Total HI is the weighted average (weights in §5.7.1)."
 *
 * It did not exist as a function. HI was tracked per component, spent and lost
 * correctly, and then never added up — which is fine until something asks what
 * the boat is worth, and §14.3 does: "Traditionalist HI vs greedy HI at era end
 * | ≥ +40 points" is a statement about a total.
 *
 * Gear and engine have no weight because they are not the boat's original
 * fabric (§5.7.1), and `hi` holds only the four that are, so a component added
 * to that record is a compile error rather than a silent change of denominator.
 */
export function totalHi(hi: Record<HiComponent, number>): number {
  const w = BALANCE.boat.hiWeights
  return hi.hull * w.hull + hi.rigging * w.rigging + hi.sails * w.sails + hi.paint * w.paint
}

/** §5.7.3: failure chance per sortie is `max(0, (60 − engine)/100)`. */
export const ENGINE_FAILURE_BASE: number = BALANCE.engine.failureBase

/** §5.3.3: any wind under engine is 1 block a unit, and calm stops mattering. */
export const ENGINE_PER_UNIT: number = BALANCE.engine.blocksPerUnit

export const DAYS_PER_SEASON: number = BALANCE.season.daysPerSeason
export const WINTER_DAYS: number = BALANCE.season.winterDays
export const EPOCH_YEAR: number = BALANCE.season.epochYear

/** §5.1: a winter is shorter than the rest of the year. */
export const balanceSeasonDays = (season: Season): number =>
  season === 'winter' ? WINTER_DAYS : DAYS_PER_SEASON
export const BLOCKS_PER_DAY: number = BALANCE.day.blocksPerDay
/**
 * §3.2: "Blocks run roughly 04:00–20:00, 2 h each."
 *
 * The hour a block starts and how long it lasts. Nothing in the rules reads
 * them — the day is eight blocks whatever the hour is — and they are here so
 * the debug UI can put a clock on a day without the clock becoming a rule.
 */
export const BLOCK_START_HOUR: number = BALANCE.day.blockStartHour
export const BLOCK_HOURS: number = BALANCE.day.blockHours
/**
 * §14.4: a number the rules turn on lives in `balance.json`. This one was a
 * bare `1` in `sea/policy.ts` with a comment arguing for it, and the comment
 * was half wrong — see the table there and `BALANCE_LOG.md`.
 */
export const RETURN_RESERVE_BLOCKS: number = BALANCE.travel.returnReserveBlocks
export const DAY_DECK_SIZE: number = BALANCE.day.dayDeckSize
export const FORECAST_TOP: number = BALANCE.day.forecastTop
export const FORECAST_REVEALED: number = BALANCE.day.forecastRevealed
export const TENSION_FLOOR: number = BALANCE.day.tensionFloor
export const STORM_TENSION: number = BALANCE.storm.triggerTension
export const SQUALL_TENSION: number = BALANCE.storm.squallTension
export const POST_STORM_TENSION: number = BALANCE.storm.postStormTension
export const SCAR_THRESHOLD: number = BALANCE.storm.scarThreshold
export const CALM_PROGRESS: number = BALANCE.travel.calmProgress
export const HEALTH_FLOOR: number = BALANCE.catch.healthFloor

/**
 * What distance is worth in the catch deck (§5.4.2 step 1, plus one lever).
 *
 * A zone's own species weights are transcribed content and are left alone; this
 * scales them by how far the boat had to sail. Not in the guide, in balance.json
 * with the reasoning, and flat below distance 1 so a bed or a one-unit trip is
 * unaffected.
 */
export const distanceWeight = (distance: number): number => {
  const table = BALANCE.zones.weightByDistance as unknown as Record<string, number>
  return table[String(distance)] ?? 1
}

/**
 * §5.10: two boats share one hold of 20 crates, you take half the sale value,
 * and a storm does a quarter less damage to both.
 *
 * None of the three were in the code, all three are transcribed, and the hold
 * is the one that decides whether the far ground is reachable at all.
 */
export const PAIR_SHARED_HOLD: number = BALANCE.zones.pair.sharedHold
export const PAIR_VALUE_SHARE: number = BALANCE.zones.pair.valueShare
export const PAIR_STORM_MULTIPLIER: number = BALANCE.zones.pair.stormDamageMultiplier

/** §5.10's shared hold, measured in distance: how far it is worth going. */
export const PAIR_FARTHEST: number = BALANCE.zones.pair.farthest

/**
 * The hauls a day has to leave room for, or the boat is out all night (§5.1).
 *
 * Next to `day.blocksPerDay` on purpose: a longer day without a longer
 * reservation stops being a decision about distance and becomes a decision
 * about idling.
 */
export const MIN_FISHING_BLOCKS: number = BALANCE.zones.minFishingBlocks

/** §5.10: "up to 2 per week", and "offered at dawn if partnership >= 40". */
export const PAIR_DAYS_PER_WEEK: number = BALANCE.zones.pair.daysPerWeek
export const PARTNERSHIP_TO_OFFER: number = BALANCE.zones.pair.partnershipToOffer

/**
 * A block of travel out, at §5.3.3's median rather than its worst.
 *
 * The filter prices the dear direction at the worst rate and this one at the
 * median, because a boat plans to get out in the usual wind and comes home in
 * whatever it finds. Both numbers are here so the asymmetry is visible rather
 * than a pair of literals that look like an oversight.
 */
export const TRAVEL_OUT_PER_UNIT: number = BALANCE.zones.travelOutPerUnit
export const LOW_HEALTH_BONUS: number = BALANCE.catch.lowHealthBonus
export const LOW_HEALTH_THRESHOLD: number = BALANCE.catch.lowHealthThreshold
export const MAX_SEA_BLOCKS: number = BALANCE.limits.maxSeaBlocks
export const MAX_CAMPAIGN_STEPS: number = BALANCE.limits.maxCampaignSteps
export const MAX_DAY_ACTIONS: number = BALANCE.limits.maxDayActions
export const WORST_BLOCKS_PER_UNIT: number = BALANCE.travel.worstBlocksPerUnit

// ---------------------------------------------------------------------------
// Banded tables
//
// Every "component condition X means Y" table in the guide is a descending
// band. Reading one is a lookup in the first row whose minCondition the value
// clears, so the bands MUST descend: an ascending table silently applies the
// wrong rule to every value, and no test would notice. validate-rules asserts
// the ordering for all of them.
// ---------------------------------------------------------------------------

function band<T extends BandedRule>(table: readonly T[], value: number): T {
  for (const row of table) {
    if (value >= row.minCondition) return row
  }
  return table[table.length - 1]!
}

/** §5.5.2: fleet pressure for the era, on the three fish grounds. */
export const fleetPressure = (era: EraId): number => {
  const table = BALANCE.bank.fleetPressure as unknown as Record<EraId, number>
  return table[era] ?? table.e1
}

/** §5.7.2: wear charged once per sortie, on arrival. */
export const wearPerSortie = (): Record<ComponentId, number> =>
  BALANCE.boat.wearPerSortie as unknown as Record<ComponentId, number>

/** §5.7.2: wear charged per strength-3 card revealed. */
export const wearPerStrength3 = (): Partial<Record<ComponentId, number>> =>
  BALANCE.boat.wearPerStrength3Card

/** §5.7.2: wear charged at season settlement for a boat that did not work. */
export const wearPerSeasonIdle = (): Record<ComponentId, number> =>
  BALANCE.boat.wearPerSeasonIdle as unknown as Record<ComponentId, number>

export const travelBlocks = (direction: 'out' | 'back', wind: WindDirection): number =>
  (BALANCE.travel[direction] as Record<string, number>)[wind] ?? 1

/** §5.3.3: extra blocks worn sails cost per N units travelled. */
export const sailPenaltyPer = (condition: number): number =>
  band(BALANCE.travel.sailsPenalty, condition).perUnits!

export const canSail = (condition: number): boolean =>
  condition >= BALANCE.travel.canSailMinCondition

/** §5.3.4 step 1: the draw penalty for tired gear. */
export const gearDrawMod = (condition: number): number =>
  band(BALANCE.catch.gearDrawPenalty, condition).delta!

/** §5.4.2 step 2: the size distribution for a bank at this health. */
export const sizeTable = (health: number): Record<CatchSize, number> => {
  for (const row of BALANCE.catch.sizeTables as readonly HealthBand[]) {
    if (health >= row.minHealth) return row as unknown as Record<CatchSize, number>
  }
  const last = (BALANCE.catch.sizeTables as readonly HealthBand[]).at(-1)!
  return last as unknown as Record<CatchSize, number>
}

/** §5.3.5: hold space lost and leak chance for a tired hull. */
export const hullPenalty = (condition: number): { hold: number; leakChance: number } => {
  const row = band(BALANCE.zones.hullHoldPenalty, condition)
  return { hold: row.hold!, leakChance: row.leakChance! }
}

export const holdCapacity = (era: EraId, dredge: boolean): number => {
  const caps = BALANCE.zones.holdCapacity as unknown as Record<
    EraId,
    { fish: number; dredge: number }
  >
  const table = caps[era] ?? caps.e1
  return dredge ? table.dredge : table.fish
}

export const staminaPool = (crewCount: number): number =>
  BALANCE.stamina.poolBase + BALANCE.stamina.poolPerCrew * crewCount

export const demand = (era: EraId, season: Season): number => {
  const table = BALANCE.market.demand as unknown as Record<EraId, Record<Season, number>>
  return (table[era] ?? table.e1)[season]
}

/** §5.6.4: the freshness multiplier, 0 meaning spoiled. */
export const freshness = (daysSinceCatch: number, iceBox: boolean): number => {
  const table = iceBox ? BALANCE.market.freshness.iceBox : BALANCE.market.freshness.noIce
  return (table as unknown as Record<string, number>)[String(daysSinceCatch)] ?? 0
}

export const buyerModifier = (buyer: string): number =>
  BALANCE.market.buyers[buyer as keyof typeof BALANCE.market.buyers]?.modifier ?? 1

export const buyerLimit = (buyer: string): number =>
  BALANCE.market.buyers[buyer as keyof typeof BALANCE.market.buyers]?.limitPerDay ?? -1

export const fleetSize = (era: EraId): number => {
  const table = BALANCE.fleet.size as unknown as Record<EraId, number>
  return table[era] ?? table.e1
}

export const livingCost = (era: EraId): number => {
  const table = BALANCE.economy.livingPerSeason as unknown as Record<EraId, number>
  return table[era] ?? 30
}

export const bankGroups: readonly BankGroup[] = ['coastal', 'pelagic', 'offshore'] as const

/** Clamp `value` between `min` and `max`, inclusive. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** §5.19: clam bed configuration (Era IV). */
export const CLAM_BEDS = BALANCE.clamBeds
