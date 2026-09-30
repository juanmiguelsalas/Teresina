import balance from '../../balance.json' with { type: 'json' }
import type { ClamBed, EraId, GameState, Season } from './types.js'

/**
 * §5.19, the dredge and the clam beds. Era IV's whole economy, and the reason
 * Era IV is an era rather than a later date.
 *
 * Everything here is a pure function of the balance table except
 * `settleBeds`, which is the §5.19.4 season settlement. The split is deliberate:
 * the collapse test and the haul arithmetic are the two places a band can be
 * wrong, and they are the two places a test can be right.
 *
 * The beds themselves live on `state.beds` (typed since the guide was
 * transcribed and read by nothing until now), so a bed's biomass is part of the
 * save and a campaign that is closed and reopened resumes the same ground.
 */

const CLAM = balance.clamBeds

export interface BedDef {
  biomass: number
  species: string
}

/** §5.19.3's per-haul choice: return the undersized, or keep all of it. */
export type SieveChoice = 'strict' | 'loose'

export const BED_DEFS = CLAM.beds as unknown as Record<string, BedDef>

/** §5.19.2's four beds, and §5.19.4's `capacity = starting biomass × 1.2`. */
export const bedCapacity = (bedId: string): number =>
  (BED_DEFS[bedId]?.biomass ?? 0) * CLAM.capacityMultiplier

/** A fresh set of beds, for the moment Era IV opens. */
export function initialBeds(): Record<string, ClamBed> {
  const out: Record<string, ClamBed> = {}
  for (const [bedId, def] of Object.entries(BED_DEFS)) {
    out[bedId] = { biomass: def.biomass, capacity: bedCapacity(bedId), closed: false }
  }
  return out
}

/**
 * §5.19.4's `fleetDredges`, which rises each chapter-year: 8 in 1983, 14 in
 * 1986, 18 in 1989. A year between two of them keeps the earlier count, so the
 * number is a step and not an interpolation — the guide gives three values for
 * an era and a straight line between them would be a number the guide does not
 * have.
 */
export function fleetDredges(year: number): number {
  const table = CLAM.fleetDredges as unknown as Record<string, number>
  const years = Object.keys(table)
    .map(Number)
    .filter((y) => !Number.isNaN(y) && y <= year)
    .sort((a, b) => a - b)
  const latest = years[years.length - 1]
  return latest === undefined ? 0 : (table[String(latest)] ?? 0)
}

/** §5.19.5: `clamSupply = clamp(1.3 − 0.03 × fleetDredges, 0.6, 1.3)`. */
export function clamSupply(year: number): number {
  const p = CLAM.price
  const raw = p.supplyBase - p.supplyPerDredge * fleetDredges(year)
  return Math.min(p.supplyBase, Math.max(p.supplyFloor, raw))
}

/** §5.19.4: "a bed below 15% of capacity is collapsed". */
export const bedCollapsed = (bed: ClamBed): boolean =>
  bed.biomass < bed.capacity * CLAM.collapseFraction

/**
 * §5.19.3: `sacks = min(round(biomass × 0.012 × gearFactor), holdLeft)` where
 * `gearFactor` is `gear/100`, times the collapse penalty if the bed is down.
 *
 * This is the haul *before* the sieve, because §5.19.3 makes the sieve a choice
 * made on each haul and not a property of the boat. The two things it costs are
 * not the same and that is the whole of the decision: the strict sieve returns
 * the undersized, so it keeps 75% of the sacks and costs the bed only what it
 * keeps; the loose sieve keeps all of them and costs the bed half as much
 * again. More money now against a ground that gives less later.
 */
export function bedYield(bed: ClamBed, gear: number, holdLeft: number): number {
  if (holdLeft <= 0) return 0
  const gearFactor = Math.max(0, gear) / 100
  const raw = bed.biomass * CLAM.haul.yieldPerBiomass * gearFactor
  const penalty = bedCollapsed(bed) ? CLAM.collapseYieldMultiplier : 1
  return Math.min(Math.max(0, Math.round(raw * penalty)), holdLeft)
}

/**
 * §5.19.3's sieve, applied to a haul that has already been drawn.
 *
 * Kept beside `bedYield` and not inside it because the two numbers it produces
 * are not variants of one yield — the strict sieve's *take* is its own yield,
 * while the loose sieve's take is half as much again on top of the full yield.
 * A single function returning both was the version that put them the wrong way
 * round, so the shape here is the one the guide's sentence has.
 */
export function applySieve(full: number, choice: SieveChoice): { sacks: number; take: number } {
  if (choice === 'strict') {
    const sacks = Math.round(full * (1 - CLAM.haul.strictSackPenalty))
    return { sacks, take: sacks }
  }
  return { sacks: full, take: full * CLAM.haul.looseTakeMultiplier }
}

/**
 * §5.19.4's season settlement:
 *
 *   growth    = 0.25 × biomass × (1 − biomass / capacity)
 *   fleetTake = fleetDredges(era, year) × 6
 *   biomass   = clamp(biomass + growth − fleetTake − playerTake, 0, capacity)
 *
 * `playerTake` is the sum of §5.19.3's takes over the season, accumulated by the
 * sortie, for the same reason §5.5.2 spends `playerNet` at the settlement: the
 * haul is a decision, the ground's response to it is a season.
 *
 * A collapsed bed "recovers at half speed", which is read as halving the growth
 * term and nothing else. The fleet still takes its full share, so a bed that
 * fell over is not defended by being down.
 */
export function settleBeds(
  state: GameState,
  _season: Season,
  playerTake: Record<string, number>,
): Record<string, ClamBed> {
  const beds = state.beds
  if (!beds) return {}
  const dredges = fleetDredges(state.date.year)
  const fleetTake = dredges * CLAM.fleetTakePerDredge
  for (const [bedId, bed] of Object.entries(beds)) {
    const collapsed = bedCollapsed(bed)
    const growth =
      CLAM.growthRate *
      bed.biomass *
      (1 - bed.biomass / bed.capacity) *
      (collapsed ? CLAM.collapseRecoveryMultiplier : 1)
    bed.biomass = Math.min(
      bed.capacity,
      Math.max(0, bed.biomass + growth - fleetTake - (playerTake[bedId] ?? 0)),
    )
  }
  return beds
}

/** The beds a family can work, in the order the guide lists them. */
export const BED_IDS: readonly string[] = Object.keys(BED_DEFS)

/** True once any bed is below §5.19.4's collapse line. */
export const anyBedCollapsed = (beds: Record<string, ClamBed> | undefined): boolean =>
  beds !== undefined && Object.values(beds).some(bedCollapsed)

/** Which beds are down, for the log and the harness. */
export const collapsedBeds = (beds: Record<string, ClamBed> | undefined): string[] =>
  beds === undefined
    ? []
    : Object.entries(beds)
        .filter(([, b]) => bedCollapsed(b))
        .map(([id]) => id)

/** §5.19.1: the conversion is mandatory, so Era IV cannot be entered without it. */
export const CLAM_ERA: EraId = 'e4'
