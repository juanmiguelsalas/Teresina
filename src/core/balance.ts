import balance from '../../balance.json' with { type: 'json' }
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

export interface BandedRule {
  minCondition: number
  [key: string]: number
}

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

export const RECOGNITION = BALANCE.recognition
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

export const FIRST_DUE_SEASON: Season = BALANCE.era1.notes.firstDue as Season

export const TONINO_REPAY_CHANCE: number = BALANCE.era1.tonino.repayChance

export const HIRED_SAILOR_PER_SORTIE = BALANCE.economy.hiredSailorPerSortie

export const hiredSailorWage = (era: EraId): number =>
  (HIRED_SAILOR_PER_SORTIE as Record<string, number | undefined>)[era] ?? 0

export const lireRate = (era: EraId): number => {
  const table = BALANCE.economy.lireRate as Record<string, number | undefined>
  return table[era] ?? table.e1 ?? 500
}

export const ERAS = BALANCE.eras
export const ERA_ORDER: readonly EraId[] = BALANCE.eras.order as EraId[]
export const ERA2 = BALANCE.era2
export const ERA3 = BALANCE.era3

export const TOURISM = BALANCE.tourism

export const eraStartYear = (era: EraId): number => {
  const row = (ERAS as unknown as Record<string, { startYear: number } | undefined>)[era]
  return row?.startYear ?? EPOCH_YEAR
}

export const eraYears = (era: EraId): number => {
  const row = (ERAS as unknown as Record<string, { years: number } | undefined>)[era]
  return row?.years ?? 0
}

export const eraChapterYears = (era: EraId): readonly number[] => {
  const row = (ERAS as unknown as Record<string, { chapterYears?: number[] } | undefined>)[era]
  const years = row?.chapterYears
  return years && years.length > 0 ? years : [eraStartYear(era)]
}

export const eraChapterYearSpan = (era: EraId, chapterYears: number): readonly number[] =>
  eraChapterYears(era).slice(0, Math.max(1, chapterYears))

export const eraEndYear = (era: EraId, chapterYears: number): number => {
  const span = eraChapterYearSpan(era, chapterYears)
  return span[span.length - 1] ?? eraStartYear(era)
}

export const eraSpanYears = (era: EraId, chapterYears: number): number => {
  const span = eraChapterYearSpan(era, chapterYears)
  return span[span.length - 1]! - span[0]! + 1
}

export const isChapterYear = (era: EraId, year: number, chapterYears: number): boolean =>
  eraChapterYearSpan(era, chapterYears).includes(year)

export const nextEra = (era: EraId): EraId | null => {
  const row = (ERAS as unknown as Record<string, { next?: string } | undefined>)[era]
  return (row?.next as EraId | undefined) ?? null
}

export const FUEL_PER_BLOCK: number = BALANCE.engine.fuelPerBlock

export function totalHi(hi: Record<HiComponent, number>): number {
  const w = BALANCE.boat.hiWeights
  return hi.hull * w.hull + hi.rigging * w.rigging + hi.sails * w.sails + hi.paint * w.paint
}

export const ENGINE_FAILURE_BASE: number = BALANCE.engine.failureBase
export const ENGINE_PER_UNIT: number = BALANCE.engine.blocksPerUnit

export const DAYS_PER_SEASON: number = BALANCE.season.daysPerSeason
export const WINTER_DAYS: number = BALANCE.season.winterDays
export const EPOCH_YEAR: number = BALANCE.season.epochYear

export const balanceSeasonDays = (season: Season): number =>
  season === 'winter' ? WINTER_DAYS : DAYS_PER_SEASON
export const BLOCKS_PER_DAY: number = BALANCE.day.blocksPerDay
export const BLOCK_START_HOUR: number = BALANCE.day.blockStartHour
export const BLOCK_HOURS: number = BALANCE.day.blockHours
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

export const distanceWeight = (distance: number): number => {
  const table = BALANCE.zones.weightByDistance as unknown as Record<string, number>
  return table[String(distance)] ?? 1
}

export const PAIR_SHARED_HOLD: number = BALANCE.zones.pair.sharedHold
export const PAIR_VALUE_SHARE: number = BALANCE.zones.pair.valueShare
export const PAIR_STORM_MULTIPLIER: number = BALANCE.zones.pair.stormDamageMultiplier

export const PAIR_FARTHEST: number = BALANCE.zones.pair.farthest

export const MIN_FISHING_BLOCKS: number = BALANCE.zones.minFishingBlocks

export const PAIR_DAYS_PER_WEEK: number = BALANCE.zones.pair.daysPerWeek
export const PARTNERSHIP_TO_OFFER: number = BALANCE.zones.pair.partnershipToOffer

export const TRAVEL_OUT_PER_UNIT: number = BALANCE.zones.travelOutPerUnit
export const LOW_HEALTH_BONUS: number = BALANCE.catch.lowHealthBonus
export const LOW_HEALTH_THRESHOLD: number = BALANCE.catch.lowHealthThreshold
export const MAX_SEA_BLOCKS: number = BALANCE.limits.maxSeaBlocks
export const MAX_CAMPAIGN_STEPS: number = BALANCE.limits.maxCampaignSteps
export const MAX_DAY_ACTIONS: number = BALANCE.limits.maxDayActions
export const WORST_BLOCKS_PER_UNIT: number = BALANCE.travel.worstBlocksPerUnit

function band<T extends BandedRule>(table: readonly T[], value: number): T {
  for (const row of table) {
    if (value >= row.minCondition) return row
  }
  return table[table.length - 1]!
}

export const fleetPressure = (era: EraId): number => {
  const table = BALANCE.bank.fleetPressure as unknown as Record<EraId, number>
  return table[era] ?? table.e1
}

export const wearPerSortie = (): Record<ComponentId, number> =>
  BALANCE.boat.wearPerSortie as unknown as Record<ComponentId, number>

export const wearPerStrength3 = (): Partial<Record<ComponentId, number>> =>
  BALANCE.boat.wearPerStrength3Card

export const wearPerSeasonIdle = (): Record<ComponentId, number> =>
  BALANCE.boat.wearPerSeasonIdle as unknown as Record<ComponentId, number>

export const travelBlocks = (direction: 'out' | 'back', wind: WindDirection): number =>
  (BALANCE.travel[direction] as Record<string, number>)[wind] ?? 1

export const sailPenaltyPer = (condition: number): number =>
  band(BALANCE.travel.sailsPenalty, condition).perUnits!

export const canSail = (condition: number): boolean =>
  condition >= BALANCE.travel.canSailMinCondition

export const gearDrawMod = (condition: number): number =>
  band(BALANCE.catch.gearDrawPenalty, condition).delta!

export const sizeTable = (health: number): Record<CatchSize, number> => {
  for (const row of BALANCE.catch.sizeTables as readonly HealthBand[]) {
    if (health >= row.minHealth) return row as unknown as Record<CatchSize, number>
  }
  const last = (BALANCE.catch.sizeTables as readonly HealthBand[]).at(-1)!
  return last as unknown as Record<CatchSize, number>
}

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

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export const CLAM_BEDS = BALANCE.clamBeds
