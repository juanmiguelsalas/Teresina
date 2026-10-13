/**
 * The Naval Lab's telemetry, read from the core.
 *
 * The simulator this feeds used to run on numbers written into the screen: a
 * top speed per era (5.5 / 7.5 / 9.8 / 10.5 knots), a 40-knot wind scale, a
 * 28/92/40% "trawl efficiency", a 32/55/110/160-crate hold. The sea loop has
 * never read a knot, and the holds it does read are 10 / 12 / 12 / 12 (§5.3.5).
 *
 * The core does not measure speed in knots at all: §5.3.3 charges BLOCKS per
 * distance unit, §5.1 gives a day eight of them, §5.3.4 charges one per haul,
 * and a worn sail costs extra blocks per unit. So that is what the lab reports:
 * blocks, cards, damage and coins — each one the output of the function the sea
 * loop itself calls, not a second opinion about it.
 *
 * What is *not* read from the core here is the running state (engine on, paired,
 * and the four conditions): those are facts about the voyage in progress, and
 * the lab shows the voyage in progress rather than an idealised one.
 */
import {
  BLOCKS_PER_DAY,
  FUEL_PER_BLOCK,
  LOW_HEALTH_THRESHOLD,
  MIN_FISHING_BLOCKS,
  PAIR_SHARED_HOLD,
  RETURN_RESERVE_BLOCKS,
  SCAR_THRESHOLD,
  STORM_TENSION,
  TENSION_FLOOR,
  TRAVEL,
  canSail,
  holdCapacity as balanceHoldCapacity,
  hullPenalty,
  sailPenaltyPer,
} from '../core/balance.js'
import { Rng } from '../core/rng.js'
import {
  ZONES,
  baseValue,
  buildCatchDeck,
  drawHaul,
  haulDrawCount,
  zoneHealth,
} from '../core/sea/catch.js'
import {
  fleetOutRatio,
  riskThresholds,
  signalFor,
  trueTopTension,
  weatherQuality,
} from '../core/sea/fleet.js'
import { zoneDistance } from '../core/sea/policy.js'
import {
  cardOf,
  revealCard,
  shouldSink,
  stormDamage,
  travelCost,
  type TravelCost,
} from '../core/sea/weather.js'
import type {
  BankGroup,
  ComponentId,
  EraId,
  FleetSignal,
  Season,
  Wind,
  WindDirection,
  ZoneId,
} from '../core/types.js'

export interface LabInput {
  era: EraId
  season: Season
  zone: ZoneId
  /** The weather card being revealed, in the id the deck uses (`bora_2`). */
  cardId: string
  /** The wind the day was carrying before that card. */
  prevailing: Wind
  /** §5.2.3: the tension the day carries into the card. A storm needs 10. */
  tension: number
  /** §5.7.3: the engine is running, has fuel and has not failed. */
  engine: boolean
  /** §5.10: a pair sortie, whose shared hold and bonus draw the lab shows too. */
  paired: boolean
  gear: number
  hull: number
  sails: number
  banks: Record<BankGroup, number>
  /** Draws the average haul is measured over. The seed is fixed, so it repeats. */
  samples?: number
}

export interface LabReadout {
  card: {
    id: string
    tension: number
    delta: number
    wind: Wind
    storms: boolean
    /** §5.2.4: a squall lands the storm at a lower tension. */
    squall: boolean
    /** §5.2.1 `fog`: cards the next haul loses. */
    fogPenalty: number
  }
  travel: {
    sailing: boolean
    /** §5.3.3: blocks one unit costs, before the worn-sail surcharge. */
    out: number
    back: number
    /** §5.3.3: calm under sail spends the block and makes no ground. */
    outProgress: number
    backProgress: number
    /** §5.3.3: N in "+1 block per N units", 0 when the sails are sound. */
    sailPenaltyPer: number
    /** The same surcharge for a whole leg of this ground's distance. */
    legPenalty: number
  }
  crossing: {
    distance: number
    /** Blocks the legs cost, distance and worn-sail surcharge included. */
    out: number
    back: number
    blocks: number
    /** §5.3.3: calm under sail spends its blocks and makes no ground at all. */
    stalled: boolean
    /** Blocks of the eight-block day left for hauls. One block each. */
    fishingBlocks: number
    /** §5.3.3 and `minFishingBlocks`: a crossing that leaves less is not worth it. */
    fits: boolean
    /** What the sea policy keeps in hand beyond the bare cost of getting home. */
    reserve: number
  }
  haul: {
    /** Cards a haul brings up (§5.3.4 step 1). */
    cards: number
    /** §5.3.4: on poor grounds the draw tilts toward weed and debris. */
    lowHealth: boolean
    /** §5.3.5: crates the hold takes, and what a tired hull costs it. */
    hold: number
    holdAfterHull: number
    /** Hauls needed to fill that hold. */
    haulsToFill: number
    /** Hauls the day has blocks for at this ground. */
    hauls: number
    haulable: boolean
  }
  storm: {
    /** §5.2.4.1: D = 10 + 5 x strength, before lightening and escorts. */
    total: number
    byComponent: Partial<Record<ComponentId, number>>
    /** §5.2.4: the tension a storm needs. */
    threshold: number
    /** §5.7.5: a component taking this much in one storm keeps a scar. */
    scars: boolean
    /** §5.2.4.7: a second storm sinks a hull this battered. */
    secondStormSinks: boolean
  }
  fleet: {
    /** §5.6.3 step 3: how the fleet reads this weather, 0..1. */
    quality: number
    /** §5.6.3 step 2: the share of boats whose threshold clears T3. */
    ratio: number
    signal: FleetSignal
    thresholds: number[]
  }
  coins: {
    /** Average value of one haul, sampled from the real deck and draws. */
    perHaul: number
    samples: number
    /** §5.16: fuel a block burns with the engine running. */
    fuelPerBlock: number
    /** What the crossing costs in fuel alone, engine included. */
    fuel: number
  }
}

/** §5.3.3: the worn-sail surcharge for a leg of `units`, as the loop charges it. */
export function sailLegPenalty(sails: number, units: number): number {
  const per = sailPenaltyPer(sails)
  if (per === 0) return 0
  return per === 1 ? units : Math.floor(units / per)
}

/**
 * Measure one haul's value by drawing from the real deck with a fixed seed.
 *
 * A haul is a draw, not a sum, so the only honest single number is an average
 * over draws. The seed is a function of the inputs, so the same configuration
 * always reports the same figure and the lab does not jitter as it re-renders.
 */
function averageHaulCoins(input: LabInput, count: number): number {
  const samples = input.samples ?? 120
  const deck = buildCatchDeck({
    zone: input.zone,
    season: input.season,
    era: input.era,
    banks: input.banks,
  })
  const rng = Rng.fromSeed('naval-lab', input.zone, input.cardId, input.season, input.era, samples)
  const groups = ZONES[input.zone].banks as BankGroup[]
  const lowHealth = zoneHealth(input.banks, groups) < LOW_HEALTH_THRESHOLD

  let coins = 0
  for (let i = 0; i < samples; i++) {
    const draw = drawHaul(deck, rng, {
      count,
      era: input.era,
      banks: input.banks,
      lowHealth,
      gearCondition: input.gear,
    })
    for (const card of draw.cards) {
      if (card.kind === 'fish') coins += baseValue(card.id, card.size, input.season)
    }
  }

  return coins / samples
}

/** Everything the lab shows, each figure traced to the function that owns it. */
export function labReadout(input: LabInput): LabReadout {
  const card = cardOf(input.cardId)
  // §5.2.3: a windless card (fog, squall, clearing) leaves the wind where it
  // was, and the running tension is the day's, not the card's alone.
  const reveal = revealCard(input.cardId, {
    tension: Math.max(TENSION_FLOOR, input.tension),
    wind: input.prevailing,
  })
  const wind = reveal.wind
  const sailing = canSail(input.sails)
  const distance = zoneDistance(input.zone)

  const travelOpts = { engine: input.engine, sailing, sailPenaltyBlocks: 0 }
  const outUnit: TravelCost = travelCost(wind, 'out', travelOpts)
  const backUnit: TravelCost = travelCost(wind, 'back', travelOpts)

  // §5.3.3 charges the table per unit and the worn sails per N units, so a leg
  // of `distance` units costs the table's rate times the distance plus the
  // surcharge the whole leg has earned. The loop accumulates the same two terms
  // block by block; it charges no surcharge at all with the engine running.
  const legPenalty = input.engine ? 0 : sailLegPenalty(input.sails, distance)
  const outLeg = distance * outUnit.blocks + legPenalty
  const backLeg = distance * backUnit.blocks + legPenalty
  const crossingBlocks = outLeg + backLeg
  // §5.3.3: calm under sail spends the block and makes no ground, so the
  // crossing is never made and the day never reaches the fishing.
  const stalled = outUnit.progress === 0 || backUnit.progress === 0
  const fishingBlocks = stalled ? 0 : BLOCKS_PER_DAY - crossingBlocks

  const gear = Math.max(0, input.gear)
  const haulable = gear > 0
  const cards = haulDrawCount({
    zone: input.zone,
    gear,
    paired: input.paired,
    fogPenalty: reveal.fogPenalty ?? 0,
  })

  // §5.10: a pair works the combined hold, not two of the single boat's.
  const hold = input.paired ? PAIR_SHARED_HOLD : balanceHoldCapacity(input.era, false)
  const holdAfterHull = Math.max(0, hold - hullPenalty(input.hull).hold)

  const damage = stormDamage({ wind, lighten: false, escort: false, duringHaul: false })

  // §5.6.3 reads the day's top cards. A lab day is the one card on the bench.
  const t3 = trueTopTension([input.cardId])
  const ratio = fleetOutRatio(input.era, t3)

  return {
    card: {
      id: input.cardId,
      tension: reveal.tension,
      delta: reveal.delta,
      wind,
      storms: reveal.storm === true,
      squall: card.squall === true,
      fogPenalty: reveal.fogPenalty ?? 0,
    },
    travel: {
      sailing,
      out: outUnit.blocks,
      back: backUnit.blocks,
      outProgress: outUnit.progress,
      backProgress: backUnit.progress,
      sailPenaltyPer: sailPenaltyPer(input.sails),
      legPenalty,
    },
    crossing: {
      distance,
      out: outLeg,
      back: backLeg,
      blocks: crossingBlocks,
      stalled,
      fishingBlocks,
      fits: !stalled && fishingBlocks >= MIN_FISHING_BLOCKS,
      reserve: RETURN_RESERVE_BLOCKS,
    },
    haul: {
      cards,
      lowHealth: zoneHealth(input.banks, ZONES[input.zone].banks) < LOW_HEALTH_THRESHOLD,
      hold,
      holdAfterHull,
      haulsToFill: cards > 0 ? Math.ceil(holdAfterHull / cards) : 0,
      hauls: Math.max(0, fishingBlocks),
      haulable,
    },
    storm: {
      total: damage.total,
      byComponent: damage.byComponent,
      threshold: STORM_TENSION,
      scars: Object.values(damage.byComponent).some((amount) => (amount ?? 0) >= SCAR_THRESHOLD),
      secondStormSinks: shouldSink(input.hull, damage.total, 2),
    },
    fleet: {
      quality: weatherQuality([input.cardId]),
      ratio,
      signal: signalFor(ratio),
      thresholds: riskThresholds(input.era),
    },
    coins: {
      perHaul: haulable ? averageHaulCoins(input, cards) : 0,
      samples: input.samples ?? 120,
      fuelPerBlock: FUEL_PER_BLOCK,
      fuel: input.engine ? crossingBlocks * FUEL_PER_BLOCK : 0,
    },
  }
}

/** The five real winds of §5.3.3, read off the travel table they steer. */
export const WIND_CHOICES = Object.keys(TRAVEL.out) as WindDirection[]
