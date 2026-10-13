/**
 * The catch half of the sea table (§5.4).
 *
 * Owns the `catch` stream exclusively. Every draw here — species, size, and
 * whether a card is special at all — comes out of that one generator, in a
 * fixed order, so that a haul is reproducible from (zone, season, bank health,
 * draw count) and the number of draws is the only thing that moves.
 */
import speciesData from '../../../content/rules/species.json' with { type: 'json' }
import zonesData from '../../../content/rules/zones.json' with { type: 'json' }
import {
  CATCH,
  HEALTH_FLOOR,
  distanceWeight,
  gearDrawMod,
  LOW_HEALTH_BONUS,
  BLOCKS_PER_DAY as balanceBlocksPerDay,
  holdCapacity as balanceHoldCapacity,
  hullPenalty as balanceHullPenalty,
  sizeTable,
  staminaPool as balanceStaminaPool,
} from '../balance.js'
import type { Rng } from '../rng.js'
import type { BankGroup, CatchCard, CatchSize, EraId, Season, SpeciesId, ZoneId } from '../types.js'

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export interface Species {
  id: SpeciesId
  nameEn: string
  nameIt: string
  zones: ZoneId[]
  bestSeasons: Season[]
  bank: BankGroup
  baseValue: number
  eras: EraId[]
  /** Per-zone relative abundance. AUTHORED — see $weightGap in the JSON. */
  weight: Partial<Record<ZoneId, number>>
  unit?: 'sack'
}

const RAW_SPECIES = speciesData.species as Record<string, Omit<Species, 'id'>>

export const SPECIES: Record<SpeciesId, Species> = Object.fromEntries(
  Object.entries(RAW_SPECIES).map(([id, s]) => [id, { id: id as SpeciesId, ...s }]),
) as Record<SpeciesId, Species>

export const SEASON_WEIGHT = CATCH.seasonWeight
export const SEASON_PRICE = CATCH.seasonPrice
export const SIZE_VALUE = CATCH.sizeValueMultiplier as Record<CatchSize, number>

export interface SpecialCardDef {
  id: string
  chance: number
  effect: string
  takesSpace?: boolean
  gear?: number
  eras?: EraId[]
}

export const SPECIAL_CARDS: Record<string, SpecialCardDef> = Object.fromEntries(
  Object.entries(CATCH.specialCards as Record<string, Omit<SpecialCardDef, 'id'>>).map(
    ([id, s]) => [id, { id, ...s }],
  ),
)

export const SMALL_FISH_HEALTH = CATCH.smallFishHealth

// ---------------------------------------------------------------------------
// The catch deck (§5.4.2 step 1)
// ---------------------------------------------------------------------------

export interface DeckEntry {
  species: SpeciesId
  weight: number
  health: number
}

export interface DeckInput {
  zone: ZoneId
  season: Season
  era: EraId
  /** Health of every bank group. `shellfish` is Era IV only (§5.19). */
  banks: Record<BankGroup, number>
}

/** Average health of the bank groups a zone draws from (§5.4.2, low-health rule). */
export function zoneHealth(banks: Record<BankGroup, number>, groups: BankGroup[]): number {
  if (groups.length === 0) return 0
  let total = 0
  for (const g of groups) total += banks[g] ?? 0
  return total / groups.length
}

export function isInSeason(species: Species, season: Season): boolean {
  return species.bestSeasons.includes(season)
}

/**
 * Weight every eligible species for the current zone and season:
 * `baseWeight(zone) x seasonWeight x (0.3 + health/100) x distanceWeight(zone)`.
 *
 * The health floor of 0.3 is what keeps a collapsed bank from vanishing
 * entirely — the guide's formula, and the reason a ruined ground still gives up
 * a few small fish instead of nothing.
 *
 * The distance factor is not the guide's; it is in balance.json and explained
 * there. It exists because blocks are the currency of a day and a haul three
 * units out has to out-earn one a unit out to be worth taking at all.
 */
export function buildCatchDeck(input: DeckInput): DeckEntry[] {
  const deck: DeckEntry[] = []
  for (const species of Object.values(SPECIES)) {
    if (!species.eras.includes(input.era)) continue
    if (!species.zones.includes(input.zone)) continue

    const base = species.weight[input.zone]
    if (!base) continue

    const health = input.banks[species.bank] ?? 0
    const seasonW = isInSeason(species, input.season)
      ? SEASON_WEIGHT.inSeason
      : SEASON_WEIGHT.outOfSeason
    const healthW = HEALTH_FLOOR + health / 100
    // Distance pays: a haul at sea costs blocks, and blocks are the only thing
    // a day is made of. Without this the nearest water carried the heaviest
    // species and the gradient pointed the wrong way, so no boat had a reason
    // to leave the shore. One number in balance.json, no transcribed weight
    // touched.
    const weight = base * seasonW * healthW * distanceWeight(ZONES[input.zone]?.distance ?? 1)
    if (weight <= 0) continue

    deck.push({ species: species.id, weight, health })
  }
  return deck
}

// ---------------------------------------------------------------------------
// Drawing (§5.4.2 steps 2 and 4)
// ---------------------------------------------------------------------------

export interface HaulDraw {
  cards: CatchCard[]
  /** Gear lost to `debris` and `torn_net`, to be applied by the reducer. */
  gearLoss: number
  /** `torn_net` at gear <= 20 ends the haul immediately (§5.4.2). */
  haulEnded: boolean
  /** A `war_relic` fired an event that the reducer must schedule. */
  events: string[]
  /** `gull_thief` names the card it took. */
  stolenCardId?: string
  /** `lost_gear` offers a salvage choice worth 1 coin. */
  salvageOffered: boolean
}

export interface DrawOptions {
  count: number
  era: EraId
  banks: Record<BankGroup, number>
  /** Extra probability added to `weed` and `debris` on poor grounds. */
  lowHealth: boolean
  /** Excludes a species already in this haul, so a haul is not five of one fish. */
  exclude?: SpeciesId[]
  /** Crate ids already in play, so `gull_thief` can name one. */
  keptCardIds?: string[]
  /** Crates in play with their values, so `gull_thief` steals the lowest-value crate (§5.4.2). */
  keptCrates?: Array<{ cardId: string; value: number }>
  /** Current gear condition: at or below 20 a `torn_net` ends the haul. */
  gearCondition: number
}

/**
 * Draw N cards for one haul (§5.3.4 step 1, §5.4.2).
 *
 * Order of draws per card, and it matters: first whether the card is special,
 * then the species, then the size. Rolling the species first and discarding it
 * for a special card would consume a different number of numbers per card, and
 * the deck composition would shift every time a weed chance fired.
 */
export function drawHaul(deck: DeckEntry[], rng: Rng, options: DrawOptions): HaulDraw {
  const result: HaulDraw = {
    cards: [],
    gearLoss: 0,
    haulEnded: false,
    events: [],
    salvageOffered: false,
  }

  const bonus = options.lowHealth ? LOW_HEALTH_BONUS : 0
  const excluded = new Set(options.exclude ?? [])

  for (let i = 0; i < options.count; i++) {
    const special = rollSpecial(rng, options.era, bonus)
    if (special) {
      applySpecial(special, rng, result, options)
      if (result.haulEnded) return result
      continue
    }

    const entry = pickSpecies(deck, rng, excluded)
    if (!entry) break // deck exhausted by exclusions; a haul cannot invent fish

    excluded.add(entry.species)
    const size = rollSize(rng, entry.health)
    result.cards.push({
      kind: 'fish',
      id: entry.species,
      size,
      bank: SPECIES[entry.species].bank,
    })
  }

  return result
}

/** §5.4.2 step 4: one roll per card drawn, in a fixed card order. */
function rollSpecial(rng: Rng, era: EraId, bonus: number): string | null {
  for (const [id, def] of Object.entries(SPECIAL_CARDS)) {
    if (def.eras && !def.eras.includes(era)) continue
    const chance = def.chance + (id === 'weed' || id === 'debris' ? bonus : 0)
    if (rng.chance(chance)) return id
  }
  return null
}

function applySpecial(id: string, rng: Rng, result: HaulDraw, options: DrawOptions): void {
  const def = SPECIAL_CARDS[id]!
  if (def.gear) result.gearLoss += def.gear
  // §5.4.2: a torn net at gear <= 20 ends the haul there and then.
  if (id === 'torn_net' && options.gearCondition <= 20) result.haulEnded = true
  if (id === 'war_relic') result.events.push('e1_war_relic')
  if (id === 'lost_gear') result.salvageOffered = true
  if (id === 'gull_thief') {
    if (options.keptCrates && options.keptCrates.length > 0) {
      const sorted = [...options.keptCrates].sort((a, b) => a.value - b.value)
      result.stolenCardId = sorted[0]!.cardId
    } else {
      const kept = options.keptCardIds ?? []
      if (kept.length > 0) {
        result.stolenCardId = kept[rng.int(0, kept.length)]
      }
    }
  }
}

function pickSpecies(deck: DeckEntry[], rng: Rng, excluded: Set<SpeciesId>): DeckEntry | null {
  const eligible = deck.filter((e) => !excluded.has(e.species) && e.weight > 0)
  if (eligible.length === 0) return null
  return rng.weighted(eligible, (e) => e.weight)
}

/** §5.4.2 step 2: size is a function of the species' bank group health. */
export function rollSize(rng: Rng, health: number): CatchSize {
  const table = sizeTable(health)
  return rng.weighted(
    [
      { size: 'S' as const, w: table.S },
      { size: 'M' as const, w: table.M },
      { size: 'L' as const, w: table.L },
    ],
    (s) => s.w,
  ).size
}

// ---------------------------------------------------------------------------
// Value
// ---------------------------------------------------------------------------

/** §5.4.2 step 3, before market, supply and freshness modifiers (§5.6.1). */
export function baseValue(species: SpeciesId, size: CatchSize, season: Season): number {
  const def = SPECIES[species]
  const seasonPrice = isInSeason(def, season) ? SEASON_PRICE.inSeason : SEASON_PRICE.outOfSeason
  return def.baseValue * SIZE_VALUE[size] * seasonPrice
}

// ---------------------------------------------------------------------------
// Zones
// ---------------------------------------------------------------------------

export interface ZoneDef {
  distance: number
  drawPerHaul: number
  tier: string
  banks: BankGroup[]
  name: string
  text: string
  bed?: boolean
  deep?: boolean
  era?: EraId
  unit?: 'sack'
}

export const ZONES = zonesData.zones as unknown as Record<ZoneId, ZoneDef>

export const BLOCKS_PER_DAY = balanceBlocksPerDay

/** §5.3.5: 4 + 2 x crewCount, the owner included. */
export const staminaPool = balanceStaminaPool

/** §5.3.5: a tired hull costs hold space and leaks. */
export const hullPenalty = balanceHullPenalty

/** §5.3.5: crates the hold can take, by era and gear type. */
export const holdCapacityByEra = balanceHoldCapacity

export function zoneIsAvailable(zone: ZoneId, era: EraId): boolean {
  const def = ZONES[zone]
  if (!def) return false
  if (def.bed) return era === def.era
  return true
}

/**
 * Cards one haul brings up (§5.3.4 step 1, §5.4.2): the ground's own draw, less
 * the tired gear's penalty, plus the pair's bonus, less whatever fog the last
 * card left behind. Never fewer than one: a haul that is worth making brings up
 * something.
 *
 * The sea loop and the Naval Lab both read this, so the lab cannot report a
 * number the haul itself would not produce — which is what a second copy of the
 * formula in a screen would eventually do.
 */
export function haulDrawCount(input: {
  zone: ZoneId
  gear: number
  paired: boolean
  fogPenalty: number
}): number {
  return Math.max(
    1,
    ZONES[input.zone].drawPerHaul +
      gearDrawMod(input.gear) +
      (input.paired ? CATCH.drawPerHaulBonusPair : 0) -
      input.fogPenalty,
  )
}

/** Specimen weight scaling factors by catch size category. */
const SIZE_WEIGHT_FACTORS: Record<CatchSize, number> = {
  S: 0.6,
  M: 1.0,
  L: 1.8,
}

/** Fallback base weight and rounding precision for record calculations. */
const DEFAULT_BASE_WEIGHT_KG = 2.0
const WEIGHT_ROUND_FACTOR = 10

/**
 * Calculates estimated specimen weight in kilograms for fish collection records.
 */
export function calcCatchWeight(speciesId: SpeciesId, size: CatchSize): number {
  const baseValue = SPECIES[speciesId]?.baseValue ?? DEFAULT_BASE_WEIGHT_KG
  const factor = SIZE_WEIGHT_FACTORS[size] ?? 1.0
  const weight = baseValue * factor

  return Math.round(weight * WEIGHT_ROUND_FACTOR) / WEIGHT_ROUND_FACTOR
}
