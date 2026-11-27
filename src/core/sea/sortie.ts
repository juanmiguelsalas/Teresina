import type { Rng } from '../rng.js'
import type {
  Action,
  BankGroup,
  BoatState,
  ComponentId,
  EmittedEvent,
  EraId,
  GameState,
  HauledCard,
  PendingStorm,
  RngStreamId,
  Scar,
  Season,
  SortieCrate,
  SpeciesId,
  SortieState,
  StepResult,
  Wind,
  ZoneId,
} from '../types.js'
import {
  BLOCKS_PER_DAY,
  SMALL_FISH_HEALTH,
  ZONES,
  baseValue,
  buildCatchDeck,
  drawHaul,
  haulDrawCount,
  hullPenalty,
  staminaPool,
  zoneHealth,
  zoneIsAvailable,
  calcCatchWeight,
} from './catch.js'
import { escortChance, simulateFleet, type FleetDay } from './fleet.js'
import { BED_DEFS, applySieve, bedCollapsed, bedYield, clamSupply } from '../clam.js'
import { CLAM_BEDS, SORTIE } from '../balance.js'

import {
  MAX_SEA_BLOCKS,
  POST_STORM_TENSION,
  SCAR_THRESHOLD,
  STAMINA,
  STORM as STORM_BALANCE,
  BOAT as BOAT_BALANCE,
  CATCH as CATCH_BALANCE,
  FUEL_PER_BLOCK,
  LOW_HEALTH_THRESHOLD,
  canSail as balanceCanSail,
  clamp,
  sailPenaltyPer,
  wearPerSortie,
  wearPerStrength3,
  holdCapacity as balanceHoldCapacity,
  demand,
  PAIR_SHARED_HOLD,
  PAIR_STORM_MULTIPLIER,
  PAIR_VALUE_SHARE,
} from '../balance.js'
import {
  DAY_DECK_SIZE,
  buildDayDeck,
  buildForecast,
  cardOf,
  initialWind,
  revealCard,
  shouldSink,
  stormDamage,
  travelCost,
  TENSION_FLOOR,
  type Forecast,
} from './weather.js'

export enum TravelDestination {
  Port = 'port',
  Zone = 'zone',
}

export type SeaStreams = Record<RngStreamId, Rng>

export interface SeaContext {
  dayDeck: string[]
  fleet: FleetDay
  initialWind: Wind
}

export interface SeaInput {
  state: GameState
  streams: SeaStreams
  context: SeaContext
}

function requireSortie(state: GameState): SortieState {
  if (!state.sortie) throw new Error('sea: no sortie in progress')
  return state.sortie
}

function wear(boat: BoatState, component: ComponentId, delta: number): number {
  const next = clamp(boat.condition[component] + delta, 0, 100)
  boat.condition[component] = next
  return next
}

function stormModifier(boat: BoatState, component: ComponentId): number {
  const value = boat.condition[component] ?? 100
  if (value >= 40) return 1
  if (value >= 20) return component === 'hull' ? 1.5 : component === 'rigging' ? 1.25 : 1
  return component === 'hull' ? 1.5 : 1
}

function canSail(boat: BoatState): boolean {
  return balanceCanSail(boat.condition.sails ?? 100)
}

function engineRunning(boat: BoatState, sortie: SortieState): boolean {
  return boat.hasEngine && sortie.fuel > 0 && !sortie.engineFailed
}

function sailPenalty(boat: BoatState, unitsUnderSail: number): number {
  const per = sailPenaltyPer(boat.condition.sails ?? 100)
  if (per === 0) return 0
  return per === 1 ? unitsUnderSail : Math.floor(unitsUnderSail / per)
}

export function holdCapacity(state: GameState): number {
  return balanceHoldCapacity(state.era, state.boat.gearType === 'dredge')
}

export function effectiveHold(state: GameState, sortie: SortieState | undefined): number {
  const base = sortie?.paired ? PAIR_SHARED_HOLD : holdCapacity(state)
  const { hold: penalty } = hullPenalty(state.boat.condition.hull ?? 100)
  return Math.max(0, base - penalty)
}

function shiftBank(
  state: GameState,
  group: BankGroup,
  delta: number,
  emitted: EmittedEvent[],
): void {
  if (group === 'shellfish') {
    const beds = Object.values(state.beds ?? {})
    for (const bed of beds) {
      bed.biomass = clamp(bed.biomass + delta * (bed.capacity / 100), 0, bed.capacity)
    }
    emitted.push({ type: 'BANK_SHIFT', group, delta, health: bankHealth(state, group) + delta })
    return
  }
  const next = clamp((state.banks[group] ?? 0) + delta, 0, 100)
  state.banks[group] = next
  emitted.push({ type: 'BANK_SHIFT', group, delta, health: next })
}

function bankHealth(state: GameState, group: BankGroup): number {
  if (group !== 'shellfish') return state.banks[group] ?? 0
  const beds = Object.values(state.beds ?? {})
  if (beds.length === 0) return 0
  let total = 0
  for (const bed of beds) {
    total += bed.capacity > 0 ? (bed.biomass / bed.capacity) * 100 : 0
  }
  return total / beds.length
}

export function allBanks(state: GameState): Record<BankGroup, number> {
  return {
    coastal: state.banks.coastal,
    pelagic: state.banks.pelagic,
    offshore: state.banks.offshore,
    shellfish: bankHealth(state, 'shellfish'),
  }
}

function addTension(sortie: SortieState, delta: number, emitted: EmittedEvent[]): void {
  if (delta === 0) return
  const next = Math.max(0, sortie.tension + delta)
  emitted.push({ type: 'TENSION_CHANGED', tension: next, delta: next - sortie.tension })
  sortie.tension = next
}

function maybeScar(
  state: GameState,
  component: ComponentId,
  amount: number,
  cause: Scar['cause'],
  emitted: EmittedEvent[],
): void {
  if (amount < SCAR_THRESHOLD) return
  const severity: Scar['severity'] = amount >= 20 ? 'grave' : amount >= 10 ? 'major' : 'minor'
  const scar: Scar = {
    id: `scar_${state.date.year}_${state.date.season}_${state.date.day}_${component}_${state.scars.length}`,
    era: state.era,
    date: { ...state.date },
    component,
    region: state.scars.length,
    cause,
    severity,
    repair: 'none',
    logRef: '',
  }
  state.scars.push(scar)
  emitted.push({ type: 'SCAR_CREATED', scar })
}

function drawNextCard(sortie: SortieState, streams: SeaStreams): string | null {
  if (sortie.dayDeck.length === 0) {
    if (sortie.consumed.length === 0) return null
    sortie.dayDeck = streams.weather.shuffle(sortie.consumed)
    sortie.consumed = []
  }
  const card = sortie.dayDeck.shift()
  if (card) sortie.consumed.push(card)
  return card ?? null
}

function spendBlock(
  state: GameState,
  sortie: SortieState,
  streams: SeaStreams,
  duringHaul: boolean,
  allowOvertime: boolean,
  emitted: EmittedEvent[],
): boolean {
  if (!allowOvertime && sortie.block >= BLOCKS_PER_DAY) return false
  if (sortie.block >= MAX_SEA_BLOCKS) {
    sortie.phase = 'stranded'
    emitted.push({ type: 'FORCED_RETURN', reason: 'stranded: maximum blocks reached' })
    return false
  }
  if (sortie.stamina <= 0) return false

  const cardId = drawNextCard(sortie, streams)
  if (!cardId) return false

  sortie.block += 1
  sortie.revealed.push(cardId)
  emitted.push({ type: 'CARD_REVEALED', cardId, block: sortie.block })

  if (engineRunning(state.boat, sortie) && sortie.fuel > 0) {
    sortie.fuel = Math.max(0, sortie.fuel - FUEL_PER_BLOCK)
    emitted.push({
      type: 'FUEL_SPENT',
      coins: FUEL_PER_BLOCK,
      fuel: sortie.fuel,
      block: sortie.block,
    })
  }

  if (sortie.block > BLOCKS_PER_DAY) {
    if (!sortie.nightAtSeaTensionApplied) {
      sortie.nightAtSeaTensionApplied = true
      sortie.stamina = Math.max(0, sortie.stamina + STAMINA.nightAtSea)
      emitted.push({ type: 'NIGHT_AT_SEA', block: sortie.block })
      addTension(sortie, 3, emitted)
    } else {
      addTension(sortie, 1, emitted)
    }
  }

  const result = revealCard(cardId, { tension: sortie.tension, wind: sortie.prevailingWind })

  let delta = result.delta
  if (sortie.sailTrim === 'reefed' && delta > 0) {
    const card = cardOf(cardId)
    const mitigation =
      card.squall === true ? SORTIE.reefSquallTensionRelief : SORTIE.reefBaseTensionRelief
    const nextTension = Math.max(TENSION_FLOOR, sortie.tension + Math.max(0, delta - mitigation))
    delta = nextTension - sortie.tension
    result.tension = nextTension
  }

  if (
    sortie.sailTrim === 'full' &&
    sortie.prevailingWind.strength >= SORTIE.fullSailWindThreshold
  ) {
    wear(state.boat, 'rigging', -SORTIE.fullSailRiggingWear)
    emitted.push({
      type: 'COMPONENT_DAMAGED',
      component: 'rigging',
      amount: SORTIE.fullSailRiggingWear,
    })
  }

  sortie.tension = result.tension
  sortie.prevailingWind = result.wind
  if (delta !== 0) {
    emitted.push({ type: 'TENSION_CHANGED', tension: result.tension, delta })
  }
  if (result.fogPenalty) {
    sortie.fogPenalty = (sortie.fogPenalty ?? 0) + result.fogPenalty
  }

  if (result.storm) {
    triggerStorm(sortie, duringHaul, emitted)
    return false
  }
  return true
}

function triggerStorm(sortie: SortieState, duringHaul: boolean, emitted: EmittedEvent[]): void {
  const wind = sortie.prevailingWind
  const strength = wind.direction === 'calm' ? 0 : wind.strength
  const storm: PendingStorm = {
    damage: STORM_BALANCE.damageBase + STORM_BALANCE.damagePerStrength * strength,
    wind,
    duringHaul,
    stormIndex: sortie.stormsThisSortie + 1,
  }
  sortie.pendingStorm = storm
  sortie.stormsThisSortie += 1
  emitted.push({ type: 'STORM', damage: storm.damage, wind })
}

function resolveStorm(
  input: SeaInput,
  action: Extract<Action, { type: 'STORM_CHOICE' }>,
  emitted: EmittedEvent[],
): void {
  const { state, streams, context } = input
  const sortie = requireSortie(state)
  const storm = sortie.pendingStorm
  if (!storm) throw new Error('sea: STORM_CHOICE with no storm pending')

  const escort =
    sortie.paired ||
    streams.fleet.chance(
      escortChance({
        ratio: context.fleet.signal.ratio,
        fleetRep: state.reputation.fleet,
        recognition: state.recognition,
        paired: sortie.paired,
      }),
    )

  emitted.push({
    type: 'ESCORT_SAILING',
    escorted: escort,
    fleetRep: state.reputation.fleet,
    recognition: state.recognition,
    paired: sortie.paired,
  })

  const { byComponent } = stormDamage({
    wind: storm.wind,
    lighten: action.lighten,
    escort,
    duringHaul: storm.duringHaul,
  })

  const pairRelief = sortie.paired ? PAIR_STORM_MULTIPLIER : 1

  let hullDamage = 0
  for (const [component, raw] of Object.entries(byComponent) as Array<[ComponentId, number]>) {
    const amount = raw * pairRelief * stormModifier(state.boat, component)
    if (amount <= 0) continue
    wear(state.boat, component, -amount)
    emitted.push({ type: 'COMPONENT_DAMAGED', component, amount })
    if (component === 'hull') hullDamage += amount
    maybeScar(state, component, amount, 'storm', emitted)
  }

  sortie.stamina = Math.max(0, sortie.stamina + STAMINA.storm)
  sortie.tension = POST_STORM_TENSION
  sortie.noMoreHauls = true
  sortie.pendingStorm = undefined

  if (shouldSink(state.boat.condition.hull ?? 0, hullDamage, storm.stormIndex)) {
    sortie.phase = 'sunk'
    emitted.push({ type: 'BOAT_SUNK' })
    return
  }

  if (sortie.distanceFromPort > 0) {
    sortie.phase = 'return'
    sortie.distanceLeft = sortie.distanceFromPort
    travel(input, 'back', TravelDestination.Port, emitted)
  } else {
    arrive(state, input.streams.market, emitted)
  }
}

function travel(
  input: SeaInput,
  direction: 'out' | 'back',
  destination: TravelDestination,
  emitted: EmittedEvent[],
): void {
  const { state, streams } = input
  const sortie = requireSortie(state)
  let remaining = sortie.distanceLeft
  let stalled = false
  const blockAtStart = sortie.block

  while (remaining > 0) {
    if (sortie.pendingStorm) break

    const underSail = !engineRunning(state.boat, sortie) && canSail(state.boat)
    const cost = travelCost(sortie.prevailingWind, direction, {
      engine: engineRunning(state.boat, sortie),
      sailing: canSail(state.boat),
      sailPenaltyBlocks: underSail ? sailPenalty(state.boat, sortie.unitsUnderSail) : 0,
    })

    let completed = true
    for (let b = 0; b < cost.blocks; b++) {
      if (sortie.pendingStorm) {
        completed = false
        break
      }
      const before = sortie.block
      const ok = spendBlock(state, sortie, streams, false, true, emitted)
      if (!ok) {
        if (!sortie.pendingStorm) stalled = true
        completed = false
        break
      }

      if (direction === 'back' && sortie.prevailingWind.direction === 'scirocco') {
        const lastRevealed = sortie.revealed.at(-1)
        const lastTension = lastRevealed !== undefined ? cardOf(lastRevealed).returnTension ?? 0 : 0
        addTension(sortie, lastTension, emitted)
      }
      if (sortie.block === before) {
        completed = false
        break
      }
    }

    if (stalled) break

    if (completed && cost.progress > 0) {
      remaining -= cost.progress
      if (underSail) sortie.unitsUnderSail += 1
      if (direction === 'out') {
        sortie.distanceOut += 1
        sortie.distanceFromPort += 1
      } else {
        sortie.distanceFromPort = Math.max(0, sortie.distanceFromPort - 1)
      }
    }
  }

  sortie.distanceLeft = Math.max(0, remaining)
  emitted.push({
    type: 'TRAVEL',
    direction,
    blocks: sortie.block - blockAtStart,
    wind: sortie.prevailingWind,
  })

  sortie.windWornCards ??= []
  for (const id of sortie.revealed.filter((id) => !sortie.windWornCards!.includes(id))) {
    const card = cardOf(id)
    if (card.wind === null || (card.strength ?? 0) < 3) continue
    for (const [component, amount] of Object.entries(wearPerStrength3())) {
      wear(state.boat, component as ComponentId, amount ?? 0)
    }
    sortie.windWornCards.push(id)
  }

  if (remaining > 0) {
    if (stalled) {
      sortie.phase = 'stranded'
      emitted.push({ type: 'FORCED_RETURN', reason: 'stranded: no wind and no crew' })
    } else if (direction === 'back') {
      // Storm interrupted the return journey and the boat cannot complete it.
      sortie.phase = 'stranded'
      emitted.push({ type: 'FORCED_RETURN', reason: 'stranded: cannot complete return' })
    }
    return
  }
  if (direction === 'out' || destination === TravelDestination.Zone) {
    sortie.phase = 'fishing'
  } else {
    arrive(state, input.streams.market, emitted)
  }
}

function arrive(state: GameState, rng: Rng, emitted: EmittedEvent[]): void {
  const sortie = requireSortie(state)
  sortie.phase = 'arrived'

  const paint = state.boat.condition.paint ?? 100
  for (const [component, amount] of Object.entries(wearPerSortie())) {
    let delta = amount
    if (component === 'hull' && paint < BOAT_BALANCE.paintWearThreshold) {
      delta *= BOAT_BALANCE.paintWearMultiplier
    }
    if (delta === 0) continue
    wear(state.boat, component as ComponentId, delta)
    emitted.push({ type: 'COMPONENT_DAMAGED', component: component as ComponentId, amount: -delta })
  }

  if (!state.speciesRecords) {
    state.speciesRecords = {}
  }

  for (const crate of sortie.hold) {
    const value = sortie.paired ? crate.value * PAIR_VALUE_SHARE : crate.value
    state.catchStore.push({
      ...crate,
      value,
      caughtOn: { ...state.date },
      freshness: 1,
      sold: false,
    })

    const weightKg = calcCatchWeight(crate.species, crate.size)
    const prevRecord = state.speciesRecords[crate.species]

    if (!prevRecord || weightKg > prevRecord.maxWeightKg) {
      state.speciesRecords[crate.species] = {
        maxWeightKg: weightKg,
        era: state.era,
        year: state.date.year,
      }
    }
  }
  const crates = sortie.hold.length
  sortie.hold = []

  if ((sortie.sacks ?? 0) > 0) {
    const bedId = sortie.zone
    const supply = clamSupply(state.date.year)
    const species = (BED_DEFS[bedId]?.species ?? 'striped_venus') as SpeciesId
    const perSack =
      baseValue(species, 'M', state.date.season) * demand(state.era, state.date.season) * supply
    state.catchStore.push({
      cardId: `sack_${state.date.year}_${state.date.season}_${state.date.day}_${sortie.cardCounter++}`,
      species,
      size: 'M',
      value: perSack,
      caughtOn: { ...state.date },
      freshness: 1,
      sold: false,
      clam: { bedId, sacks: sortie.sacks!, pricePerSack: perSack },
    })
    workClosedBed(state, rng, bedId, emitted)
  }
  sortie.sacks = 0

  const beforeMarket = sortie.block < BLOCKS_PER_DAY
  emitted.push({ type: 'ARRIVED', crates, beforeMarket })
  state.phase = 'market'
  emitted.push({ type: 'PHASE_CHANGED', phase: state.phase })
}

function forcedReturn(state: GameState, reason: string, emitted: EmittedEvent[]): void {
  const sortie = requireSortie(state)
  emitted.push({ type: 'FORCED_RETURN', reason })
  state.flags.exhausted = true
  sortie.phase = 'return'
}

function prepSortie(
  input: SeaInput,
  action: Extract<Action, { type: 'PREP_SORTIE' }>,
  emitted: EmittedEvent[],
): void {
  const { state, streams, context } = input
  if (!zoneIsAvailable(action.zone, state.era)) {
    throw new Error(`sea: zone "${action.zone}" is not available in ${state.era}`)
  }
  if (action.paired && state.era !== 'prologue' && state.era !== 'e1' && state.era !== 'e2') {
    throw new Error('sea: pair fishing ends after Era II')
  }
  if (action.paired && ZONES[action.zone]!.distance < 2) {
    throw new Error(`sea: pair fishing is mezzo or largo only, not "${action.zone}"`)
  }

  const zone = ZONES[action.zone]
  const crew = action.crew.length > 0 ? action.crew : ['bepi']
  const max = staminaPool(crew.length)

  const sortie: SortieState = {
    zone: action.zone,
    crew,
    paired: action.paired,
    dayDeck: context.dayDeck.slice(0, DAY_DECK_SIZE),
    consumed: [],
    revealed: [],
    block: 0,
    tension: 0,
    prevailingWind: context.initialWind,
    sailTrim: 'balanced',
    tackHeading: 'beam',
    stamina: max + (action.provisions === 'short' ? STAMINA.shortProvisions : 0),
    staminaMax: max,
    hold: [],
    stormsThisSortie: 0,
    phase: 'outbound',
    distanceLeft: zone.distance,
    provisions: action.provisions,
    fuel: action.fuel,
    jettisoned: 0,
    haulsThisSortie: 0,
    distanceOut: 0,
    distanceFromPort: 0,
    unitsUnderSail: 0,
    cardCounter: 0,
    windWornCards: [],
  }
  state.sortie = sortie

  const engine = state.boat.condition.engine ?? 100
  if (state.boat.hasEngine && engine < 40 && streams.fleet.chance((60 - engine) / 100)) {
    sortie.engineFailed = true
    emitted.push({ type: 'ENGINE_FAILED' })
  }

  travel(input, 'out', TravelDestination.Zone, emitted)
}

function haul(input: SeaInput, emitted: EmittedEvent[]): void {
  const { state, streams } = input
  const sortie = requireSortie(state)

  if (sortie.phase !== 'fishing') throw new Error('sea: HAUL outside the fishing phase')
  if (sortie.noMoreHauls) throw new Error('sea: no more hauls after a storm')
  if (sortie.pendingSieve) throw new Error('sea: answer the sieve before the next haul')
  if ((state.boat.condition.gear ?? 0) <= 0) throw new Error('sea: gear at 0 cannot haul')

  if (!spendBlock(state, sortie, streams, true, false, emitted)) {
    if (!sortie.pendingStorm) {
      emitted.push({ type: 'HAUL_ABORTED', reason: 'no blocks left' })
    }
    return
  }

  const zone = ZONES[sortie.zone]
  const gear = state.boat.condition.gear ?? 0

  if (zone.bed === true) {
    const bed = state.beds?.[sortie.zone]
    if (!bed) throw new Error(`sea: "${sortie.zone}" has no bed on this state`)
    const full = bedYield(bed, gear, balanceHoldCapacity(state.era, true) - (sortie.sacks ?? 0))
    sortie.pendingSieve = {
      bedId: sortie.zone,
      species: BED_DEFS[sortie.zone]!.species as SpeciesId,
      full,
    }
    emitted.push({ type: 'HAUL_DRAWN', cards: [], block: sortie.block, sacks: full })
    return
  }

  const count = haulDrawCount({
    zone: sortie.zone,
    gear,
    paired: sortie.paired,
    fogPenalty: sortie.fogPenalty ?? 0,
  })

  const banks = allBanks(state)
  const groups = zone.banks as BankGroup[]
  const deck = buildCatchDeck({
    zone: sortie.zone,
    season: state.date.season,
    era: state.era,
    banks,
  })

  const draw = drawHaul(deck, streams.catch, {
    count,
    era: state.era,
    banks,
    lowHealth: zoneHealth(banks, groups) < LOW_HEALTH_THRESHOLD,
    keptCardIds: sortie.hold.map((c) => c.cardId),
    keptCrates: sortie.hold,
    gearCondition: gear,
  })

  const hauled: HauledCard[] = draw.cards.map((card) => ({
    cardId: `crate_${state.date.year}_${state.date.season}_${state.date.day}_${sortie.cardCounter++}`,
    card,
  }))

  emitted.push({ type: 'HAUL_DRAWN', cards: draw.cards, block: sortie.block })

  if (draw.gearLoss > 0) {
    wear(state.boat, 'gear', -draw.gearLoss)
    emitted.push({ type: 'COMPONENT_DAMAGED', component: 'gear', amount: draw.gearLoss })
  }

  for (const eventId of draw.events) {
    emitted.push({ type: 'EVENT_FIRED', eventId })
  }

  if (draw.stolenCardId) {
    sortie.hold = sortie.hold.filter((c) => c.cardId !== draw.stolenCardId)
    emitted.push({ type: 'CARD_DISCARDED', cardId: draw.stolenCardId, reason: 'gull thief' })
  }

  if (draw.salvageOffered) {
    emitted.push({ type: 'CARD_DISCARDED', cardId: 'lost_gear', reason: 'salvage offered' })
  }

  const { leakChance } = hullPenalty(state.boat.condition.hull ?? 100)
  if (leakChance > 0 && streams.catch.chance(leakChance)) {
    sortie.stamina = Math.max(0, sortie.stamina - 1)
    emitted.push({ type: 'LEAK', stamina: sortie.stamina })
  }

  const gearAfter = wear(state.boat, 'gear', CATCH_BALANCE.gearWearPerHaul)
  emitted.push({ type: 'GEAR_WORN', gear: gearAfter })

  const heading = sortie.tackHeading ?? 'beam'
  if (heading === 'bow') {
    addTension(sortie, SORTIE.bowTackTensionPenalty, emitted)
  } else if (heading === 'quarter') {
    addTension(sortie, SORTIE.quarterTackTensionRelief, emitted)
  }

  sortie.stamina = Math.max(0, sortie.stamina + STAMINA.haul)
  sortie.haulsThisSortie += 1
  sortie.fogPenalty = undefined

  sortie.currentHaul = hauled
  if (draw.haulEnded) {
    emitted.push({ type: 'HAUL_ABORTED', reason: 'torn net, gear too low' })
  }
}

function sieve(
  input: SeaInput,
  action: Extract<Action, { type: 'SIEVE' }>,
  emitted: EmittedEvent[],
): void {
  const { state, streams } = input
  const sortie = requireSortie(state)
  const pending = sortie.pendingSieve
  if (!pending) throw new Error('sea: SIEVE with no dredge haul pending')
  if (ZONES[sortie.zone]?.bed !== true) throw new Error('sea: SIEVE is only for a bed')

  const bed = state.beds?.[pending.bedId]
  if (!bed) throw new Error(`sea: "${pending.bedId}" has no bed on this state`)

  const { sacks, take } = applySieve(pending.full, action.choice)
  const before = bedCollapsed(bed)

  bed.biomass = Math.max(0, bed.biomass - take)
  sortie.bedTake = {
    ...(sortie.bedTake ?? {}),
    [pending.bedId]: (sortie.bedTake?.[pending.bedId] ?? 0) + take,
  }
  sortie.sacks = (sortie.sacks ?? 0) + sacks
  sortie.pendingSieve = undefined

  emitted.push({
    type: 'SIEVE_CHOSEN',
    bedId: pending.bedId,
    choice: action.choice,
    sacks,
    take,
  })
  if (bedCollapsed(bed) !== before) {
    emitted.push({
      type: 'BED_SHIFT',
      bedId: pending.bedId,
      biomass: bed.biomass,
      collapsed: bedCollapsed(bed),
    })
  }

  const gearAfter = wear(state.boat, 'gear', CLAM_BEDS.haul.gearWearPerHaul)
  emitted.push({ type: 'GEAR_WORN', gear: gearAfter })
  sortie.stamina = Math.max(0, sortie.stamina + STAMINA.haul)
  sortie.haulsThisSortie += 1
  sortie.fogPenalty = undefined

  if (sortie.sacks >= balanceHoldCapacity(state.era, true)) {
    emitted.push({ type: 'HOLD_FULL', capacity: balanceHoldCapacity(state.era, true) })
  }
  void streams
}

export function workClosedBed(
  state: GameState,
  rng: Rng,
  zone: ZoneId,
  emitted: EmittedEvent[],
): void {
  const bed = state.beds?.[zone]
  if (!bed?.closed) {
    return
  }

  const cap = state.reputation.capitaneria
  state.reputation.capitaneria = Math.max(
    0,
    Math.min(100, cap + CLAM_BEDS.closedBed.capitaneriaRep),
  )
  state.flags.poachedClosedBed = true
  emitted.push({ type: 'EVENT_FIRED', eventId: 'e4.closed_bed' })
  if (rng.chance(CLAM_BEDS.closedBed.fineChance)) {
    state.cash = Math.max(0, state.cash - CLAM_BEDS.closedBed.fineCoins)
    emitted.push({ type: 'EVENT_FIRED', eventId: 'e4.closed_bed_fine' })
  }
}

function selectCatch(
  input: SeaInput,
  action: Extract<Action, { type: 'SELECT_CATCH' }>,
  emitted: EmittedEvent[],
): void {
  const { state } = input
  const sortie = requireSortie(state)
  const hauled = sortie.currentHaul ?? []
  const keep = new Set(action.keep)

  const usable = Math.max(0, effectiveHold(state, sortie) - sortie.hold.length)
  let kept = 0

  for (const { cardId, card } of hauled) {
    if (card.kind !== 'fish') continue
    const wanted = keep.has(cardId)

    if (wanted && kept < usable) {
      kept += 1
      const crate: SortieCrate = {
        cardId,
        species: card.id,
        size: card.size,
        value: baseValue(card.id, card.size, state.date.season),
      }
      sortie.hold.push(crate)
      emitted.push({ type: 'CARD_KEPT', cardId })
      if (card.size === 'S') {
        tallySmallFish(state, 'kept', card.bank, SMALL_FISH_HEALTH.keep, emitted)
      }
    } else {
      emitted.push({ type: 'CARD_DISCARDED', cardId, reason: wanted ? 'hold full' : 'released' })
      if (card.size === 'S' && !wanted) {
        tallySmallFish(state, 'released', card.bank, SMALL_FISH_HEALTH.release, emitted)
      }
    }
  }
  sortie.currentHaul = undefined
}

function tallySmallFish(
  state: GameState,
  outcome: 'kept' | 'released',
  group: BankGroup,
  delta: number,
  emitted: EmittedEvent[],
): void {
  state.flags[outcome === 'kept' ? 'smallKept' : 'smallReleased'] =
    Number(state.flags[outcome === 'kept' ? 'smallKept' : 'smallReleased'] ?? 0) + 1

  if (group === 'shellfish') {
    shiftBank(state, group, delta, emitted)
    return
  }
  const net = (state.flags.playerBankNet ?? {}) as Record<string, number>
  net[group] = (net[group] ?? 0) + delta
  state.flags.playerBankNet = net
  emitted.push({ type: 'BANK_SHIFT', group, delta, health: state.banks[group] ?? 0 })
}

function moveZone(
  input: SeaInput,
  action: Extract<Action, { type: 'MOVE_ZONE' }>,
  emitted: EmittedEvent[],
): void {
  const { state } = input
  const sortie = requireSortie(state)
  if (!zoneIsAvailable(action.zone, state.era)) {
    throw new Error(`sea: zone "${action.zone}" is not available in ${state.era}`)
  }

  const from = ZONES[sortie.zone].distance
  const to = ZONES[action.zone].distance
  const diff = to - from
  if (diff === 0) {
    sortie.zone = action.zone
    return
  }

  sortie.zone = action.zone
  sortie.distanceLeft = Math.abs(diff)
  if (diff < 0) {
    travel(input, 'back', TravelDestination.Zone, emitted)
    if (sortie.distanceLeft <= 0) {
      sortie.phase = 'fishing'
    }
  } else {
    travel(input, 'out', TravelDestination.Zone, emitted)
  }
}

function returnHome(input: SeaInput, emitted: EmittedEvent[]): void {
  const sortie = requireSortie(input.state)
  sortie.phase = 'return'
  sortie.distanceLeft = sortie.distanceFromPort
  travel(input, 'back', TravelDestination.Port, emitted)
}

function setSailTrim(
  input: SeaInput,
  action: Extract<Action, { type: 'SET_SAIL_TRIM' }>,
  emitted: EmittedEvent[],
): void {
  const { state } = input
  const sortie = requireSortie(state)

  const isReefing = action.trim === 'reefed' && sortie.sailTrim !== 'reefed'
  if (isReefing) {
    sortie.stamina = Math.max(0, sortie.stamina - SORTIE.reefStaminaCost)
    if (sortie.stamina === 0) {
      forcedReturn(state, 'exhaustion from reefing sails', emitted)
    }
  }

  sortie.sailTrim = action.trim
  sortie.tackHeading = action.heading
  emitted.push({ type: 'SAIL_TRIMMED', trim: action.trim, heading: action.heading })
}

export function seaStep(input: SeaInput, action: Action): StepResult {
  const emitted: EmittedEvent[] = []

  if (input.state.sortie?.pendingStorm && action.type !== 'STORM_CHOICE') {
    throw new Error('sea: a storm is pending; the only legal action is STORM_CHOICE')
  }

  switch (action.type) {
    case 'PREP_SORTIE':
      prepSortie(input, action, emitted)
      break
    case 'HAUL':
      haul(input, emitted)
      break
    case 'SELECT_CATCH':
      selectCatch(input, action, emitted)
      break
    case 'SIEVE':
      sieve(input, action, emitted)
      break
    case 'MOVE_ZONE':
      moveZone(input, action, emitted)
      break
    case 'SET_SAIL_TRIM':
      setSailTrim(input, action, emitted)
      break
    case 'RETURN':
      returnHome(input, emitted)
      break
    case 'STORM_CHOICE':
      resolveStorm(input, action, emitted)
      break
    default:
      throw new Error(`sea: "${action.type}" is not a sea action`)
  }

  const sortie = input.state.sortie
  const over =
    sortie === undefined ||
    sortie.phase === 'arrived' ||
    sortie.phase === 'sunk' ||
    sortie.phase === 'stranded' ||
    sortie.pendingStorm !== undefined
  if (!over && sortie.stamina <= 0) {
    forcedReturn(input.state, 'crew exhausted', emitted)
    returnHome(input, emitted)
  }

  return { state: input.state, emitted }
}

export interface SeaDaySetup {
  context: SeaContext
  forecast: Forecast
  emitted: EmittedEvent[]
}

export function beginDay(
  state: GameState,
  streams: SeaStreams,
  options: { knowledge?: string[] } = {},
): SeaDaySetup {
  const emitted: EmittedEvent[] = []
  const season: Season = state.date.season

  const dayDeck = buildDayDeck(season, streams.weather)
  const forecast = buildForecast(
    dayDeck,
    streams.weather,
    options.knowledge?.includes('read_the_bora') === true,
  )

  const fleetDay = simulateFleet({
    era: state.era,
    dayDeck,
    banks: allBanks(state),
    rng: streams.fleet,
  })

  const context: SeaContext = {
    dayDeck,
    fleet: fleetDay,
    initialWind: initialWind(forecast),
  }

  emitted.push({
    type: 'FORECAST_READY',
    top3: forecast.top3,
    revealed: forecast.revealed,
    signal: fleetDay.signal,
  })

  return { context, forecast, emitted }
}

export type { EraId, ZoneId }
