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
  holdCapacity,
} from '../balance.js'
import type { Action, CatchCard, GameState, SeizureLoss, ZoneId } from '../types.js'
import { ZONES, hullPenalty } from '../sea/catch.js'
import { travelCost, WEATHER_CARDS } from '../sea/weather.js'

export type BotId = 'cautious' | 'greedy' | 'traditionalist' | 'random' | 'pro'

export const BOT_IDS: BotId[] = ['cautious', 'greedy', 'traditionalist', 'random', 'pro']

export interface BotProfile {
  sailIfVisibleTensionBelow: number
  turnBackAtTension: number
  releasesSmallFish: boolean
  keepsSmallFish: boolean
  cautiousZone: boolean
  fillsTheHold: boolean
  quickRepairs: boolean
  refusesModern: boolean
  chaos: number
  homeMargin: number
  cashReserveSeasons: number
  pairsWithTonino: boolean
  sieve: 'strict' | 'loose'
  seizureLoss: SeizureLoss
}

export const PROFILES: Record<BotId, BotProfile> = {
  cautious: {
    sailIfVisibleTensionBelow: 2,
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
    sailIfVisibleTensionBelow: 8,
    turnBackAtTension: 11,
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

export interface BotView {
  state: GameState
  profile: BotProfile
  rng: Rng
  fleetRatio: number
  visibleTension: number | null
}

export function visibleForecastTension(forecast: { revealed: string[] }): number | null {
  return forecast.revealed.reduce((sum, id) => sum + (TENSION_OF[id] ?? 0), 0)
}

const TENSION_OF: Record<string, number> = Object.fromEntries(
  Object.entries(WEATHER_CARDS).map(([id, card]) => [id, card.tension]),
)

export function shouldSail(view: BotView): boolean {
  const { profile, rng, visibleTension, state } = view
  if (profile.chaos > 0 && rng.chance(profile.chaos)) return rng.chance(0.5)

  if ((state.boat.condition.gear ?? 0) <= 0) return false

  if (visibleTension !== null && visibleTension >= profile.sailIfVisibleTensionBelow) {
    return false
  }
  return true
}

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

  if (sortie.pendingSieve) return { type: 'SIEVE', choice: profile.sieve }

  if (profile.chaos > 0 && rng.chance(profile.chaos)) {
    const legal = legalAtSeaActions(view)
    if (legal.length > 0) return rng.pick(legal)
  }

  if (mustReturn(view)) return { type: 'RETURN' }
  return { type: 'HAUL' }
}

function legalAtSeaActions(view: BotView): Action[] {
  const { state } = view
  const sortie = state.sortie!
  const legal: Action[] = [{ type: 'RETURN' }]

  const canHaul = !sortie.noMoreHauls && (state.boat.condition.gear ?? 0) > 0
  if (canHaul) legal.push({ type: 'HAUL' })

  if (sortie.pendingSieve)
    legal.push({ type: 'SIEVE', choice: 'strict' }, { type: 'SIEVE', choice: 'loose' })

  for (const zone of Object.keys(ZONES) as ZoneId[]) {
    const def = ZONES[zone]
    if (!def || def.bed) continue
    if (zone === sortie.zone) continue
    legal.push({ type: 'MOVE_ZONE', zone })
  }
  return legal
}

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
  const laden = sortie.sacks ?? sortie.hold.length
  if (laden === 0) return false
  const capacity = capacityOf(state)
  const { hold: penalty } = hullPenalty(state.boat.condition.hull ?? 100)
  return laden >= capacity - penalty
}

function capacityOf(state: GameState): number {
  return holdCapacity(state.era, state.boat.gearType === 'dredge')
}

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

export function fuelToBuy(view: BotView, zone: ZoneId): number {
  const state = view.state
  if (!state.boat.hasEngine) return 0
  const distance = ZONES[zone]?.distance ?? 1
  return distance * FUEL_PER_BLOCK
}

const worstBlocksPerUnit = 3

export function chooseKeep(view: BotView): string[] {
  const { state, profile } = view
  const hauled = state.sortie?.currentHaul ?? []
  const capacity = capacityOf(state)
  const { hold: penalty } = hullPenalty(state.boat.condition.hull ?? 100)
  const already = state.sortie?.hold.length ?? 0
  const room = Math.max(0, capacity - penalty - already)

  const fish = hauled.filter((h) => h.card.kind === 'fish')
  if (profile.releasesSmallFish) {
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

export function chooseZone(view: BotView, options: ZoneId[]): ZoneId {
  const { profile, rng, state } = view
  const dredging = state.boat.gearType === 'dredge'
  const reachable = options.filter((z) => {
    const def = ZONES[z]
    if (!def) return false
    if (def.bed) return dredging
    if (dredging) return false
    return profile.cautiousZone ? def.distance === 1 : true
  })
  if (reachable.length === 0) return options[0] ?? 'sotto_costa'

  if (profile.cautiousZone) {
    const close = reachable.filter((z) => ZONES[z]!.distance === 1)
    return close[0] ?? reachable[0]!
  }
  if (profile.chaos > 0 && rng.chance(profile.chaos)) return rng.pick(reachable)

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

export function shouldPair(view: BotView, zone: ZoneId, weekPairDays: number): boolean {
  if (!view.profile.pairsWithTonino) return false
  if (view.state.flags.toninoLeft === true) return false
  if (weekPairDays >= PAIR_DAYS_PER_WEEK) return false
  if ((view.state.partnership ?? 0) < PARTNERSHIP_TO_OFFER) return false
  if (view.state.era !== 'prologue' && view.state.era !== 'e1' && view.state.era !== 'e2') {
    return false
  }
  return (ZONES[zone]?.distance ?? 0) >= 2
}

function dayHoldsRoundTrip(zone: ZoneId, hasEngine: boolean): boolean {
  const distance = ZONES[zone]?.distance ?? 1
  const back = hasEngine ? ENGINE_PER_UNIT : worstBlocksPerUnit
  return distance * TRAVEL_OUT_PER_UNIT + MIN_FISHING_BLOCKS + distance * back <= BLOCKS_PER_DAY
}
