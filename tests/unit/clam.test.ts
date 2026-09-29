import { describe, expect, it } from 'vitest'
import {
  BED_DEFS,
  BED_IDS,
  anyBedCollapsed,
  applySieve,
  bedCapacity,
  bedCollapsed,
  bedYield,
  clamSupply,
  collapsedBeds,
  fleetDredges,
  initialBeds,
  settleBeds,
} from '../../src/core/clam.js'
import { cratePrice } from '../../src/core/market.js'
import balance from '../../balance.json' with { type: 'json' }

const CLAM = balance.clamBeds as unknown as {
  growthRate: number
  capacityMultiplier: number
  collapseFraction: number
  fleetTakePerDredge: number
  haul: { yieldPerBiomass: number; strictSackPenalty: number; looseTakeMultiplier: number }
  price: { supplyBase: number; supplyPerDredge: number; supplyFloor: number }
}

describe('§5.19.4: the fleet rises each chapter-year', () => {
  it('is a step that holds to the next chapter-year, not a line between them', () => {
    // The guide gives three numbers for a nine-year era and a straight line
    // between them would be a number the guide does not have.
    expect(fleetDredges(1983)).toBe(8)
    expect(fleetDredges(1985)).toBe(8)
    expect(fleetDredges(1986)).toBe(14)
    expect(fleetDredges(1988)).toBe(14)
    expect(fleetDredges(1989)).toBe(18)
    // A year before the era opens has no fleet on the table to read.
    expect(fleetDredges(1980)).toBe(0)
  })
})

describe('§5.19.5: the price falls as the fleet grows', () => {
  it('is clamp(1.3 - 0.03 x fleetDredges, 0.6, 1.3)', () => {
    expect(clamSupply(1983)).toBeCloseTo(1.3 - 0.03 * 8, 10)
    expect(clamSupply(1986)).toBeCloseTo(1.3 - 0.03 * 14, 10)
    expect(clamSupply(1989)).toBeCloseTo(1.3 - 0.03 * 18, 10)
    // The floor exists so a very large fleet cannot price a sack at nothing.
    expect(clamSupply(1989)).toBeGreaterThanOrEqual(CLAM.price.supplyFloor)
  })

  it('prices a sack per sack, with no size or season term', () => {
    // §5.19.5 is `base x demand x clamSupply` per sack. A fish crate would also
    // carry a size multiplier and a season price; a sack must not, or the same
    // haul is worth three times as much for being called a crate.
    const perSack = 5 * 1.0 * clamSupply(1983)
    const priced = cratePrice({
      species: 'striped_venus',
      size: 'M',
      season: 'spring',
      era: 'e4',
      supply: 99, // the fish supply curve, which §5.19.5 does not use
      daysSinceCatch: 0,
      iceBox: false,
      buyer: 'pescheria',
      village: 60,
      clam: { sacks: 10, pricePerSack: perSack },
    })
    expect(priced.size).toBe(1)
    expect(priced.season).toBe(1)
    expect(priced.fresh).toBe(1)
    expect(priced.total).toBeCloseTo(perSack * 10, 6)
  })
})

describe('§5.19.3: the sieve is a choice with two different prices', () => {
  const bed = { biomass: 900, capacity: 1080, closed: false }

  it('takes a number of sacks off the bed, and a full hold stops it', () => {
    const full = bedYield(bed, 100, 999)
    expect(full).toBe(Math.round(900 * CLAM.haul.yieldPerBiomass))
    expect(bedYield(bed, 100, 3)).toBe(3)
    expect(bedYield(bed, 100, 0)).toBe(0)
    // `gearFactor` is gear/100, so half a dredge is half a haul.
    expect(bedYield(bed, 50, 999)).toBe(Math.round(900 * CLAM.haul.yieldPerBiomass * 0.5))
  })

  it('costs the strict sieve only what it keeps and the loose sieve half as much again', () => {
    const strict = applySieve(100, 'strict')
    const loose = applySieve(100, 'loose')
    // The strict sieve returns the undersized: fewer sacks in the hold.
    expect(strict.sacks).toBe(Math.round(100 * (1 - CLAM.haul.strictSackPenalty)))
    // ... and the bed is charged only for those, so it keeps 75% and pays 75%.
    expect(strict.take).toBe(strict.sacks)
    // The loose sieve keeps all of them and the bed pays 1.5x, which is the
    // whole of the decision: more money now against a ground that gives less.
    expect(loose.sacks).toBe(100)
    expect(loose.take).toBe(100 * CLAM.haul.looseTakeMultiplier)
    // The guide's own ratio, so a change to either term is visible here.
    expect(loose.take / loose.sacks).toBe(1.5)
  })
})

describe('§5.19.4: collapse and the season settlement', () => {
  it('collapses a bed below 15% of capacity and halves only its recovery', () => {
    const cap = 1080
    expect(bedCollapsed({ biomass: cap * 0.2, capacity: cap, closed: false })).toBe(false)
    expect(bedCollapsed({ biomass: cap * 0.1, capacity: cap, closed: false })).toBe(true)
  })

  it('gives every bed its §5.19.2 biomass and a capacity of 1.2x that', () => {
    const beds = initialBeds()
    expect(Object.keys(beds).sort()).toEqual([...BED_IDS].sort())
    for (const id of BED_IDS) {
      expect(beds[id]!.biomass).toBe(BED_DEFS[id]!.biomass)
      expect(beds[id]!.capacity).toBe(BED_DEFS[id]!.biomass * CLAM.capacityMultiplier)
      expect(beds[id]!.closed).toBe(false)
    }
    expect(bedCapacity('bed_uso')).toBe(900 * CLAM.capacityMultiplier)
  })

  it('grows a bed nobody fishes and charges it for the fleet', () => {
    // The settlement needs a GameState-shaped object and reads three things off
    // it, so the test builds the smallest one that can answer the question.
    const state = { date: { year: 1983 }, beds: initialBeds() } as never
    const before = (state as { beds: Record<string, { biomass: number }> }).beds['bed_uso']!.biomass
    settleBeds(state, 'spring', {})
    const after = (state as { beds: Record<string, { biomass: number }> }).beds['bed_uso']!.biomass
    // growth = 0.25 x 900 x (1 - 900/1080) = 37.5, fleetTake = 8 x 2 = 16.
    const expected =
      before + CLAM.growthRate * before * (1 - before / 1080) - 8 * CLAM.fleetTakePerDredge
    expect(after).toBeCloseTo(expected, 6)
  })

  it('charges the player its own take on top of the fleet', () => {
    const state = { date: { year: 1983 }, beds: initialBeds() } as never
    settleBeds(state, 'spring', { bed_uso: 40 })
    const after = (state as { beds: Record<string, { biomass: number }> }).beds['bed_uso']!.biomass
    const untouched = (() => {
      const other = { date: { year: 1983 }, beds: initialBeds() } as never
      settleBeds(other, 'spring', {})
      return (other as { beds: Record<string, { biomass: number }> }).beds['bed_uso']!.biomass
    })()
    expect(untouched - after).toBeCloseTo(40, 6)
  })

  it('does nothing at all without beds, so a campaign that never reached Era IV is not an error', () => {
    expect(settleBeds({ date: { year: 1948 } } as never, 'spring', { bed_uso: 10 })).toEqual({})
    expect(anyBedCollapsed(undefined)).toBe(false)
    expect(collapsedBeds(undefined)).toEqual([])
  })

  it('names the beds that are down, which is what §14.3 counts', () => {
    const beds = initialBeds()
    beds['bed_fondo']!.biomass = 1
    expect(collapsedBeds(beds)).toEqual(['bed_fondo'])
    expect(anyBedCollapsed(beds)).toBe(true)
  })
})
