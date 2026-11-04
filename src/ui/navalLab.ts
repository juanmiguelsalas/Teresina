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
  cardId: string
  prevailing: Wind
  tension: number
  engine: boolean
  paired: boolean
  gear: number
  hull: number
  sails: number
  banks: Record<BankGroup, number>
  samples?: number
}

export interface LabReadout {
  card: {
    id: string
    tension: number
    delta: number
    wind: Wind
    storms: boolean
    squall: boolean
    fogPenalty: number
  }
  travel: {
    sailing: boolean
    out: number
    back: number
    outProgress: number
    backProgress: number
    sailPenaltyPer: number
    legPenalty: number
  }
  crossing: {
    distance: number
    out: number
    back: number
    blocks: number
    stalled: boolean
    fishingBlocks: number
    fits: boolean
    reserve: number
  }
  haul: {
    cards: number
    lowHealth: boolean
    hold: number
    holdAfterHull: number
    haulsToFill: number
    hauls: number
    haulable: boolean
  }
  storm: {
    total: number
    byComponent: Partial<Record<ComponentId, number>>
    threshold: number
    scars: boolean
    secondStormSinks: boolean
  }
  fleet: {
    quality: number
    ratio: number
    signal: FleetSignal
    thresholds: number[]
  }
  coins: {
    perHaul: number
    samples: number
    fuelPerBlock: number
    fuel: number
  }
}

export function sailLegPenalty(sails: number, units: number): number {
  const per = sailPenaltyPer(sails)
  if (per === 0) return 0
  return per === 1 ? units : Math.floor(units / per)
}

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

export function labReadout(input: LabInput): LabReadout {
  const card = cardOf(input.cardId)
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

  const legPenalty = input.engine ? 0 : sailLegPenalty(input.sails, distance)
  const outLeg = distance * outUnit.blocks + legPenalty
  const backLeg = distance * backUnit.blocks + legPenalty
  const crossingBlocks = outLeg + backLeg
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

  const hold = input.paired ? PAIR_SHARED_HOLD : balanceHoldCapacity(input.era, false)
  const holdAfterHull = Math.max(0, hold - hullPenalty(input.hull).hold)

  const damage = stormDamage({ wind, lighten: false, escort: false, duringHaul: false })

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

export const WIND_CHOICES = Object.keys(TRAVEL.out) as WindDirection[]
