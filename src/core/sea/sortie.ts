/**
 * The sea table (§4.1, "At sea"), headless.
 *
 * A pure reducer: (state, streams, context, action) -> StepResult. It never
 * touches the DOM, never reads the clock, and never mutates its input (§13.4).
 * The UI drives it; the simulation harness drives it with a policy function.
 * Both get the same answers for the same actions, which is the point of
 * building it headless first.
 *
 * Four streams are consumed here, and only these four:
 *
 *   weather   cards, the forecast, the choice of which cards to show
 *   catch     species, size, special cards, the leak roll
 *   events    reserved for event scheduling; see note below
 *   fleet     the day's supply curve, engine failure, the escort roll
 *
 * `market`, `interlude` and `npcSails` are untouched by a sortie, and that is
 * deliberate rather than an oversight. Leaving them alone here is what lets a
 * haul be added to the game without re-rolling anything that already happened.
 */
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
import balance from '../../../balance.json' with { type: 'json' }

/** §5.19's table, read here for the two numbers the sortie spends. */
const CLAM_BEDS = balance.clamBeds

/** Tactical sail trim and point of sail modifiers. */
const REEF_STAMINA_COST = 1
const REEF_SQUALL_TENSION_RELIEF = 2
const REEF_BASE_TENSION_RELIEF = 1
const FULL_SAIL_WIND_THRESHOLD = 2
const FULL_SAIL_RIGGING_WEAR = 1
const BOW_TACK_TENSION_PENALTY = 2
const QUARTER_TACK_TENSION_RELIEF = -1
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

/** Per-day results the sortie needs but does not own. */
export interface SeaContext {
  /** The day deck, built at dawn from the `weather` stream. */
  dayDeck: string[]
  /** The fleet's day, built at dawn from the `fleet` stream. */
  fleet: FleetDay
  /** The wind the day starts with: the first forecast card that has one. */
  initialWind: Wind
}

export interface SeaInput {
  state: GameState
  streams: SeaStreams
  context: SeaContext
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function requireSortie(state: GameState): SortieState {
  if (!state.sortie) throw new Error('sea: no sortie in progress')
  return state.sortie
}

function wear(boat: BoatState, component: ComponentId, delta: number): number {
  const next = clamp(boat.condition[component] + delta, 0, 100)
  boat.condition[component] = next
  return next
}

/** §5.7.3: storm-damage modifiers per component band. */
function stormModifier(boat: BoatState, component: ComponentId): number {
  const value = boat.condition[component] ?? 100
  if (value >= 40) return 1
  if (value >= 20) return component === 'hull' ? 1.5 : component === 'rigging' ? 1.25 : 1
  return component === 'hull' ? 1.5 : 1
}

/** §5.7.3: below 20 the sails cannot hold wind and the boat is engine-only. */
function canSail(boat: BoatState): boolean {
  return balanceCanSail(boat.condition.sails ?? 100)
}

function engineRunning(boat: BoatState, sortie: SortieState): boolean {
  return boat.hasEngine && sortie.fuel > 0 && !sortie.engineFailed
}

/** §5.3.3: worn sails cost +1 block per 2 units, below 40 +1 per unit. */
function sailPenalty(boat: BoatState, unitsUnderSail: number): number {
  const per = sailPenaltyPer(boat.condition.sails ?? 100)
  if (per === 0) return 0
  // `per` is the N in "+1 block per N units"; 1 means every unit.
  return per === 1 ? unitsUnderSail : Math.floor(unitsUnderSail / per)
}

/** §5.3.5: 10 crates in Era I, 12 after the refit, 16 sacks with the dredge. */
export function holdCapacity(state: GameState): number {
  return balanceHoldCapacity(state.era, state.boat.gearType === 'dredge')
}

/**
 * §5.10: with Tonino aboard the hold is the _combined_ one, 20 crates.
 *
 * This is the rule that makes the far ground reachable. §5.1 gives 8 blocks a
 * day and §5.3.3 charges one a unit each way, so a boat two or three units out
 * gets two or four blocks of fishing — one or two hauls, five to ten cards
 * against a hold of ten. It cannot fill the hold, so the far zones lose to the
 * close water no matter what the deck holds. Two boats make one crossing and
 * have somewhere to put the catch, which is the whole trade §5.10 is offering.
 *
 * The hull penalty still applies: a leaky boat is a leaky boat for both crews.
 */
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
    // §5.19: a bed holds biomass against a capacity, not a 0-100 health, so the
    // catch-deck formula reads biomass/capacity and a shift moves biomass.
    const beds = Object.values(state.beds ?? {})
    for (const bed of beds) {
      // A +/-0.5 style health shift is applied to the depleted fraction, so a
      // bed at 30% capacity gains less absolute biomass than a full one. That
      // is what keeps a small release meaningful without letting a full bed
      // regenerate itself.
      bed.biomass = clamp(bed.biomass + delta * (bed.capacity / 100), 0, bed.capacity)
    }
    emitted.push({ type: 'BANK_SHIFT', group, delta, health: bankHealth(state, group) + delta })
    return
  }
  const next = clamp((state.banks[group] ?? 0) + delta, 0, 100)
  state.banks[group] = next
  emitted.push({ type: 'BANK_SHIFT', group, delta, health: next })
}

/**
 * Read a bank group's health on the 0-100 scale the catch deck expects.
 *
 * The three fishing grounds store health directly; a clam bed stores biomass
 * against a capacity, so the two are normalised here rather than making every
 * caller remember which is which.
 */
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

/** Every bank group as a plain record, for the deck builder. */
/**
 * Bank health as the catch deck reads it: the three fish banks plus the beds'
 * average, which is what §5.19's biomass stands in for. Exported because a view
 * that builds a deck — the Naval Lab — has to hand it the same record the haul
 * does, and a second copy of the bed average in a screen would drift.
 */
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

/** §5.7.5: a scar appears when a component takes >= 5 damage in one event. */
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

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------

/** Take the next card off the deck, reshuffling the remainder if exhausted. */
function drawNextCard(sortie: SortieState, streams: SeaStreams): string | null {
  if (sortie.dayDeck.length === 0) {
    if (sortie.consumed.length === 0) return null
    // §5.2.3 step 1: shuffle the remaining 16 and keep dealing.
    sortie.dayDeck = streams.weather.shuffle(sortie.consumed)
    sortie.consumed = []
  }
  const card = sortie.dayDeck.shift()
  if (card) sortie.consumed.push(card)
  return card ?? null
}

/**
 * Spend one block and reveal exactly one weather card (§5.1).
 *
 * Every block at sea reveals a card — travel, hauls and waiting alike. This is
 * the only place a block is consumed, so a block can never be spent without
 * also revealing, which is the invariant the rest of the table rests on.
 *
 * `allowOvertime` is the difference between a boat that is fishing and a boat
 * that is trying to get home. The day is eight blocks, but a boat caught out at
 * B7 keeps sailing: §5.1 charges it +3 tension and then +1 per further block.
 * Those "further blocks" only exist if something can still be spent, so travel
 * may run past the end of the day and fishing may not.
 *
 * Returns false when the sortie is suspended: a storm triggered, the day ran
 * out, or the crew is done. Either way the caller must stop spending.
 */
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

  // §5.16: "1 coin per block at sea with the engine running" — and "the player
  // may sail instead when wind allows, to save fuel". The second clause is what
  // makes the first a running quantity, and it was never drawn down: `fuel` was
  // set once at prep and only ever tested `> 0`, so it was a boolean wearing a
  // number's clothes. `fuelToBuy` sizes fuel for the run home alone, and a boat
  // that bought exactly that much ran its engine for the entire day.
  //
  // The money is NOT charged here. `paySortieCosts` already debits the fuel up
  // front, on the reading that the family decides how much of the crossing to
  // pay for before it leaves; charging again per block would bill twice for one
  // rule. What the sea loop owes is the draw-down, so that the quantity bought
  // is the quantity available, and a boat that runs dry loses the engine
  // mid-sortie and falls back on the sails it has.
  if (engineRunning(state.boat, sortie) && sortie.fuel > 0) {
    sortie.fuel = Math.max(0, sortie.fuel - FUEL_PER_BLOCK)
    emitted.push({
      type: 'FUEL_SPENT',
      coins: FUEL_PER_BLOCK,
      fuel: sortie.fuel,
      block: sortie.block,
    })
  }

  // §5.1: past the end of B7 the boat is at sea overnight. +3 once, then +1
  // for every block after that.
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
    const mitigation = card.squall === true ? REEF_SQUALL_TENSION_RELIEF : REEF_BASE_TENSION_RELIEF
    const nextTension = Math.max(TENSION_FLOOR, sortie.tension + Math.max(0, delta - mitigation))
    delta = nextTension - sortie.tension
    result.tension = nextTension
  }

  if (sortie.sailTrim === 'full' && sortie.prevailingWind.strength >= FULL_SAIL_WIND_THRESHOLD) {
    wear(state.boat, 'rigging', -FULL_SAIL_RIGGING_WEAR)
    emitted.push({
      type: 'COMPONENT_DAMAGED',
      component: 'rigging',
      amount: FULL_SAIL_RIGGING_WEAR,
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

// ---------------------------------------------------------------------------
// Storms (§5.2.4)
// ---------------------------------------------------------------------------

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

  // §5.2.4.3. Pair fishing is an automatic escort: Tonino is right there.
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

  // Said out loud, because §5.14 hangs the fleet's opinion of this boat on
  // escorts and nothing outside this function could see one. Pair fishing
  // counts: Tonino is a partner of the fleet by another name, and §5.5.3's
  // practice is the fleet's own, so a boat that never draws a stranger out
  // into a storm is not a boat the fleet stopped sailing with.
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

  // §5.10: storm damage x0.75 on both boats when fishing as a pair. Two hulls
  // and two crews are the reason the trip is survivable, and it is a relief
  // paid for in half the catch rather than a discount on the crossing.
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

  // §5.2.4.6: "No more hauls are allowed: the boat must return." That applies
  // whatever the boat was doing when the storm hit, including a leg still
  // outbound — and without this the sortie would sit in the water with no
  // action left to take, because nothing else ever resumes an interrupted leg.
  if (sortie.distanceFromPort > 0) {
    sortie.phase = 'return'
    sortie.distanceLeft = sortie.distanceFromPort
    travel(input, 'back', TravelDestination.Port, emitted)
  } else {
    // The storm caught the boat before it made any ground, so it is still at
    // the port: it has burned the morning and comes home empty.
    arrive(state, input.streams.market, emitted)
  }
}

// ---------------------------------------------------------------------------
// Travel (§5.3.3)
// ---------------------------------------------------------------------------

/**
 * Cover the remaining distance, one unit at a time.
 *
 * Each unit consults the prevailing wind *at that moment* and spends the
 * blocks that wind costs. Every block reveals a card, which may change the
 * wind before the next unit — so this has to be a loop, and it has to re-read
 * the wind each time round.
 */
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
  // What this leg costs, as opposed to how far into the day the sortie is. The
  // M1 debug UI printed `sortie.block` here and called it "travel back 6
  // blocks" on a leg that cost one, because by then the boat had been out six
  // blocks — a number that is true of the day and useless for the leg, which
  // is the leg the reader is looking at.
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
      // Travel is the one thing that may run past the end of the day.
      const ok = spendBlock(state, sortie, streams, false, true, emitted)
      if (!ok) {
        // A storm is a suspension, not a stall: the sortie resumes when the
        // player answers. Only a crew that cannot sail counts as stalled, and
        // stopping there is what stops a becalmed boat spinning forever.
        if (!sortie.pendingStorm) stalled = true
        completed = false
        break
      }

      // §5.2.1: a scirocco return costs +1 tension per block while prevailing.
      if (direction === 'back' && sortie.prevailingWind.direction === 'scirocco') {
        addTension(sortie, cardOf(sortie.revealed.at(-1)!).returnTension ?? 0, emitted)
      }
      if (sortie.block === before) {
        completed = false
        break
      }
    }

    if (stalled) break

    // Ground is only made for the whole leg. A storm that interrupts the last
    // block leaves the boat short of the unit it was paying for, which is
    // exactly the position the player is then asked to decide about.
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

  // §5.7.2: a strength-3 card is a blow, and it wears the rig whether or not
  // the boat was sailing at the time. Charged per card revealed, which is the
  // one place in §5.7.2 that is not per-sortie or per-haul.
  for (const id of sortie.revealed) {
    const card = cardOf(id)
    if (card.wind === null || (card.strength ?? 0) < 3) continue
    for (const [component, amount] of Object.entries(wearPerStrength3())) {
      wear(state.boat, component as ComponentId, amount ?? 0)
    }
  }

  if (remaining > 0) {
    // A guide gap, not a transcription one. §5.3.5 sends an exhausted crew
    // home, but it says nothing about a crew that is exhausted and becalmed
    // with no engine: the boat cannot sail and cannot drift anywhere useful.
    // Rather than invent a rule, the sortie ends where it is and says so.
    if (stalled) {
      sortie.phase = 'stranded'
      emitted.push({ type: 'FORCED_RETURN', reason: 'stranded: no wind and no crew' })
    }
    return
  }
  if (direction === 'out' || destination === TravelDestination.Zone) {
    sortie.phase = 'fishing'
  } else {
    arrive(state, input.streams.market, emitted)
  }
}

// ---------------------------------------------------------------------------
// Arrival (§5.3.6)
// ---------------------------------------------------------------------------

function arrive(state: GameState, rng: Rng, emitted: EmittedEvent[]): void {
  const sortie = requireSortie(state)
  sortie.phase = 'arrived'

  // §5.7.2: wear per sortie, charged once on arrival. Paint below 40 makes the
  // hull work harder, which is the guide's way of saying a shabby boat costs
  // more to keep than a painted one.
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
    // §5.10: you receive 50% of the total sale value on a pair sortie. The
    // split is applied to the crate's value on the way into the store rather
    // than at the market, so the price board, the buyers' quotas and the log
    // all see the same crate: the money is halved, the fish is still fish.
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

  // §5.19.5: a dredge day lands sacks, not cards, and the price per sack is
  // fixed at the moment of landing. The fleet's size is a property of the date,
  // so a sack in the store in 1989 was dredged at 1989's `clamSupply` and not
  // at whatever the table says when it is sold — which is the whole of Era IV's
  // trap, that the price falls under a hold that is already full.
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
    // §5.19.4's "dredging a closed bed: +50% yield ... 30% chance of a fine".
    // Charged on landing rather than on the haul, because the hold is already
    // in and the question the guide asks is whether it was a poached one.
    workClosedBed(state, rng, bedId, emitted)
  }
  sortie.sacks = 0

  // Arriving before the end of B7 opens the market; after that, the pescheria
  // is closed and the catch waits for morning. Sortie arrival always leads to market (§12.1).
  const beforeMarket = sortie.block < BLOCKS_PER_DAY
  emitted.push({ type: 'ARRIVED', crates, beforeMarket })
  state.phase = 'market'
  emitted.push({ type: 'PHASE_CHANGED', phase: state.phase })
}

/**
 * §5.3.5: stamina 0 forces the return, and the crew is exhausted — they cannot
 * sail the next day. The flag is on state rather than on the sortie because it
 * has to survive the boat being unloaded and the day being closed out.
 */
function forcedReturn(state: GameState, reason: string, emitted: EmittedEvent[]): void {
  const sortie = requireSortie(state)
  emitted.push({ type: 'FORCED_RETURN', reason })
  state.flags.exhausted = true
  sortie.phase = 'return'
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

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
    throw new Error('sea: pair fishing ends after Era II (§5.10)')
  }
  // §5.10: "mezzo or largo only". Pairing in the close water is not offered,
  // because the close water does not need a second boat to be worth sailing to
  // — and §5.10's own terms (a shared hold, half the value) are the price of
  // reaching the far ground, so charging them inshore would be a tax with no
  // distance to show for it.
  if (action.paired && ZONES[action.zone]!.distance < 2) {
    throw new Error(`sea: pair fishing is mezzo or largo only (§5.10), not "${action.zone}"`)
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
  }
  state.sortie = sortie

  // §5.7.3: a worn engine may fail once per sortie. Fleet stream, because the
  // failure is the boat's own luck and not the sea's.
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
  if (sortie.noMoreHauls) throw new Error('sea: no more hauls after a storm (§5.2.4.6)')
  if (sortie.pendingSieve) throw new Error('sea: answer the sieve before the next haul (§5.19.3)')
  if ((state.boat.condition.gear ?? 0) <= 0) throw new Error('sea: gear at 0 cannot haul')

  // A haul costs one block, and the card is revealed before anything is drawn.
  // No overtime: you cannot fish at night.
  if (!spendBlock(state, sortie, streams, true, false, emitted)) {
    if (!sortie.pendingStorm) {
      emitted.push({ type: 'HAUL_ABORTED', reason: 'no blocks left' })
    }
    return
  }

  const zone = ZONES[sortie.zone]
  const gear = state.boat.condition.gear ?? 0

  // §5.19.3: a bed is dredged, not drawn. The haul is a number of sacks read
  // off the bed's biomass, and the choice of sieve is still ahead of the player,
  // so this returns before the card deck is touched.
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

  // Ids are minted now, not at unload: §5.3.4 step 3 is a decision over cards
  // that are not in the hold yet, so they have to be addressable.
  const hauled: HauledCard[] = draw.cards.map((card) => ({
    cardId: `crate_${state.date.year}_${state.date.season}_${state.date.day}_${sortie.cardCounter++}`,
    card,
  }))

  emitted.push({ type: 'HAUL_DRAWN', cards: draw.cards, block: sortie.block })

  // §5.3.4 step 2: special cards resolve immediately, before the keep/release
  // decision is even offered.
  if (draw.gearLoss > 0) {
    wear(state.boat, 'gear', -draw.gearLoss)
    emitted.push({ type: 'COMPONENT_DAMAGED', component: 'gear', amount: draw.gearLoss })
  }

  for (const eventId of draw.events) {
    emitted.push({ type: 'EVENT_FIRED', eventId })
  }

  // §5.4.2: gull thief takes the crate from the hold.
  if (draw.stolenCardId) {
    sortie.hold = sortie.hold.filter((c) => c.cardId !== draw.stolenCardId)
    emitted.push({ type: 'CARD_DISCARDED', cardId: draw.stolenCardId, reason: 'gull thief' })
  }

  if (draw.salvageOffered) {
    emitted.push({ type: 'CARD_DISCARDED', cardId: 'lost_gear', reason: 'salvage offered' })
  }

  // §5.3.5: a tired hull leaks.
  const { leakChance } = hullPenalty(state.boat.condition.hull ?? 100)
  if (leakChance > 0 && streams.catch.chance(leakChance)) {
    sortie.stamina = Math.max(0, sortie.stamina - 1)
    emitted.push({ type: 'LEAK', stamina: sortie.stamina })
  }

  // §5.3.4 step 4: wear.
  const gearAfter = wear(state.boat, 'gear', CATCH_BALANCE.gearWearPerHaul)
  emitted.push({ type: 'GEAR_WORN', gear: gearAfter })

  const heading = sortie.tackHeading ?? 'beam'
  if (heading === 'bow') {
    addTension(sortie, BOW_TACK_TENSION_PENALTY, emitted)
  } else if (heading === 'quarter') {
    addTension(sortie, QUARTER_TACK_TENSION_RELIEF, emitted)
  }

  sortie.stamina = Math.max(0, sortie.stamina + STAMINA.haul)
  sortie.haulsThisSortie += 1
  sortie.fogPenalty = undefined

  sortie.currentHaul = hauled
  if (draw.haulEnded) {
    emitted.push({ type: 'HAUL_ABORTED', reason: 'torn net, gear too low' })
  }
}

/**
 * §5.19.3: answer the sieve, and the two prices of the answer.
 *
 * The bed is charged here rather than at the §5.19.4 settlement, for the same
 * reason §5.4.3's small fish are tallied at the haul and spent at the
 * settlement: the haul is a decision, the ground's response is a season. The
 * difference is that the *amount* is not the same on the two branches — the
 * strict sieve keeps 75% of the yield and costs the bed only that, the loose
 * one keeps all of it and costs the bed 1.5x — so the take is computed from
 * the choice and not from the sacks stowed.
 */
function sieve(
  input: SeaInput,
  action: Extract<Action, { type: 'SIEVE' }>,
  emitted: EmittedEvent[],
): void {
  const { state, streams } = input
  const sortie = requireSortie(state)
  const pending = sortie.pendingSieve
  if (!pending) throw new Error('sea: SIEVE with no dredge haul pending')
  if (ZONES[sortie.zone]?.bed !== true) throw new Error('sea: SIEVE is only for a bed (§5.19.3)')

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

  // §5.19.3: "Gear -4 per haul", transcribed, and it is the real limiter on how
  // much ground one boat can take in an era: a dredge at 100 is 25 hauls before
  // it needs the yard. The fish path's `catch.gearWearPerHaul` is a different
  // number for a different tool and neither reads the other.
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

/**
 * §5.19.4's capitaneria closing a bed, and the price of working it anyway.
 *
 * A closure is not a block: §5.19.4 makes the closed bed *richer* (+50% yield)
 * and charges for it in capitaneria standing, a fine, and the epilogue flag.
 * The incentive to poach is the point, so the mechanic is here rather than
 * prevented, and the flag is set the moment it happens because
 * `p4_never_closed` is a promise about the whole campaign.
 */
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

  // §5.19.4's "capitaneria rep -15", clamped the way every other reputation
  // shift in the game is clamped, so a bed worked a dozen times cannot take the
  // family below the table's floor and out of the reputation's own scale.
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
      // §5.4.3: keeping a small fish takes 0.5 off its ground.
      if (card.size === 'S') {
        tallySmallFish(state, 'kept', card.bank, SMALL_FISH_HEALTH.keep, emitted)
      }
    } else {
      // A card the bot wanted but could not stow was thrown back, which §5.4.3
      // does not mention: the fish was not released on purpose, so it counts as
      // neither a release nor a keep. The ground gets nothing and the season's
      // release share is not diluted by the hold's size.
      emitted.push({ type: 'CARD_DISCARDED', cardId, reason: wanted ? 'hold full' : 'released' })
      if (card.size === 'S' && !wanted) {
        tallySmallFish(state, 'released', card.bank, SMALL_FISH_HEALTH.release, emitted)
      }
    }
  }
  sortie.currentHaul = undefined
}

/**
 * §5.4.3 into §5.5.2. Releasing a small fish is +0.3 to its ground and keeping
 * one is −0.5, and §5.5.2 applies the season's sum as `playerNet` at the
 * settlement. So the effect is tallied here and spent there; it is not applied
 * to the bank mid-haul, because then the same card would count twice and a
 * family's choices would move the size table between two hauls of the same
 * morning.
 *
 * The share counter beside it is §5.5.3's gate: fleet reputation alone buys
 * nothing, the fleet has to see the behaviour.
 */
function tallySmallFish(
  state: GameState,
  outcome: 'kept' | 'released',
  group: BankGroup,
  delta: number,
  emitted: EmittedEvent[],
): void {
  state.flags[outcome === 'kept' ? 'smallKept' : 'smallReleased'] =
    Number(state.flags[outcome === 'kept' ? 'smallKept' : 'smallReleased'] ?? 0) + 1

  // A clam bed holds biomass against a capacity, not a 0-100 health, so it has
  // no season settlement to join and shifts as the fish are handled.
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

  // §5.3.2: moving between zones costs travel for the difference in distance.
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
    // Coming back toward port is travel in the return direction, and the
    // boat is not arriving at the harbour — it is arriving at the closer zone.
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

/**
 * Sets sail trim and point of sail. Reefing costs 1 stamina for crew effort.
 */
function setSailTrim(
  input: SeaInput,
  action: Extract<Action, { type: 'SET_SAIL_TRIM' }>,
  emitted: EmittedEvent[],
): void {
  const { state } = input
  const sortie = requireSortie(state)

  const isReefing = action.trim === 'reefed' && sortie.sailTrim !== 'reefed'
  if (isReefing) {
    sortie.stamina = Math.max(0, sortie.stamina - REEF_STAMINA_COST)
    if (sortie.stamina === 0) {
      forcedReturn(state, 'exhaustion from reefing sails', emitted)
    }
  }

  sortie.sailTrim = action.trim
  sortie.tackHeading = action.heading
  emitted.push({ type: 'SAIL_TRIMMED', trim: action.trim, heading: action.heading })
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

/**
 * Apply one action at sea.
 *
 * Throws on an illegal action rather than ignoring it. A rules engine that
 * quietly does nothing on a malformed action hides the bug that sent the
 * action, and across 10,000 seeds that bug is invisible anyway.
 */
export function seaStep(input: SeaInput, action: Action): StepResult {
  const emitted: EmittedEvent[] = []

  // A storm suspends the whole sortie until it is answered (§5.2.4). Without
  // this guard the individual handlers each check what matters to them, and a
  // haul sails straight through a pending storm because the fishing phase has
  // not changed yet.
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

// ---------------------------------------------------------------------------
// Dawn (§4.2)
// ---------------------------------------------------------------------------

export interface SeaDaySetup {
  context: SeaContext
  forecast: Forecast
  emitted: EmittedEvent[]
}

/**
 * Everything that happens before the player chooses to go out: the day deck,
 * the forecast, and the fleet signal.
 *
 * Split from the sortie on purpose. A land day must pay exactly the same
 * weather cost as a sea day — a player who stayed in on Tuesday and sailed on
 * Wednesday must not be able to tell the difference by the cards.
 */
export function beginDay(
  state: GameState,
  streams: SeaStreams,
  options: { knowledge?: string[] } = {},
): SeaDaySetup {
  const emitted: EmittedEvent[] = []
  const season: Season = state.date.season

  const dayDeck = buildDayDeck(season, streams.weather)
  // `read_the_bora` shows all three forecast cards (§5.2.3).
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
