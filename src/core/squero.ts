import { BOAT, ENGINE, REPUTATION, SQUERO } from './balance.js'
import type { Cambiale, ComponentId, EraId, GameState, HiComponent } from './types.js'

export type RepairMode = 'traditional' | 'quick'

export interface RepairQuote {
  /** Coins for `points` on `component`. */
  coins: number
  /** Days the boat is unavailable. Traditional work ties the boat up. */
  days: number
  /** A traditional repair leaves HI alone; a quick one costs it. */
  hiLoss: number
}

export function eraMultiplier(era: EraId): number {
  return SQUERO.eraMultiplier[era] ?? 1
}

export function quoteRepair(
  era: EraId,
  mode: RepairMode,
  component: ComponentId,
  points: number,
  /** The squero's opinion of this boat, for day modifier. */
  squeroRep = 50,
): RepairQuote {
  const rate = mode === 'traditional' ? SQUERO.traditionalPerPoint : SQUERO.quickPerPoint
  const priority = mode === 'traditional' ? dayModifierFor(squeroRep) : 0
  const days =
    mode === 'traditional' ? Math.max(1, Math.ceil(points / SQUERO.daysPerPoints) + priority) : 0
  const cap = era === 'e4' ? SQUERO.e4MaxPointsPerSeason : Number.POSITIVE_INFINITY
  const done = Math.min(points, cap)
  return {
    coins: Math.round(rate * eraMultiplier(era) * done),
    days,
    hiLoss: mode === 'quick' ? Math.ceil(done / SQUERO.hiLossPerPoints) : 0,
  }
}

export function netCost(era: EraId): number {
  return Math.round(SQUERO.newNet * eraMultiplier(era))
}

export const REPLACE_THRESHOLD = SQUERO.replaceThreshold

export function repairOnCredit(
  state: GameState,
  input: { component: ComponentId; points: number; mode: RepairMode; reserve?: number },
): { credit: number; points: number } | null {
  const current = state.boat.condition[input.component] ?? 100
  const points = Math.min(input.points, 100 - current)
  if (points <= 0) return null

  const q = quoteRepair(state.era, input.mode, input.component, points, state.reputation.squero)
  if (q.coins <= 0 || squeroCreditAvailable(state) < q.coins) return null
  if (state.cash - q.coins < (input.reserve ?? 0)) return null

  state.boat.condition[input.component] = current + points

  const note: Cambiale = {
    id: `credit_${state.date.year}_${state.date.season}_${state.date.day}_${state.notes.length}`,
    creditor: 'squero',
    amount: q.coins,
    issuedSeason: state.date.season,
    issuedYear: state.date.year,
    dueInSeasons: 1,
    interestPerSeason: SQUERO.interestPerSeason,
    strikes: 0,
  }
  state.notes.push(note)

  return { credit: q.coins, points }
}

function outstandingTo(state: GameState, creditor: string): number {
  let sum = 0
  for (const note of state.notes) {
    if (note.creditor === creditor) sum += note.amount
  }
  return sum
}

export function squeroCreditAvailable(state: GameState): number {
  return creditLimitFor(state) - outstandingTo(state, 'squero')
}

export function replaceOnCredit(
  state: GameState,
  component: ComponentId,
  _reserve = 0,
  below = REPLACE_THRESHOLD,
): { credit: number } | null {
  const current = state.boat.condition[component] ?? 100
  if (current >= below) return null
  const cost = (SQUERO.replaceCost as Partial<Record<ComponentId, number>>)[component]
  if (cost === undefined) return null
  const total = Math.round(cost * eraMultiplier(state.era))
  if (total > squeroCreditAvailable(state)) return null

  state.boat.condition[component] = SQUERO.replaceTo
  loseHistoryForReplacement(state, component)

  const note: Cambiale = {
    id: `credit_${state.date.year}_${state.date.season}_${state.date.day}_${state.notes.length}`,
    creditor: 'squero',
    amount: total,
    issuedSeason: state.date.season,
    issuedYear: state.date.year,
    dueInSeasons: 1,
    interestPerSeason: SQUERO.interestPerSeason,
    strikes: 0,
  }
  state.notes.push(note)

  return { credit: total }
}

export function repair(
  state: GameState,
  input: { component: ComponentId; points: number; mode: RepairMode; reserve?: number },
): { coins: number; points: number; days: number } | null {
  const current = state.boat.condition[input.component] ?? 100
  const points = Math.min(input.points, 100 - current)
  if (points <= 0) return null

  const q = quoteRepair(state.era, input.mode, input.component, points, state.reputation.squero)
  if (state.cash - q.coins < (input.reserve ?? 0)) return null

  state.cash -= q.coins
  state.boat.condition[input.component] = current + points

  if (q.hiLoss > 0) {
    const hiKey = input.component
    if (hiKey === 'hull' || hiKey === 'rigging' || hiKey === 'sails' || hiKey === 'paint') {
      state.boat.hi[hiKey as HiComponent] = Math.max(
        0,
        state.boat.hi[hiKey as HiComponent] - q.hiLoss,
      )
    }
  }
  return { coins: q.coins, points, days: q.days }
}

export function replaceComponent(
  state: GameState,
  component: ComponentId,
  reserve = 0,
  below = REPLACE_THRESHOLD,
): { coins: number; restored: number } | null {
  const current = state.boat.condition[component] ?? 100
  if (current >= below) return null
  const cost = (SQUERO.replaceCost as Partial<Record<ComponentId, number>>)[component]
  if (cost === undefined) return null
  const total = Math.round(cost * eraMultiplier(state.era))
  if (state.cash - total < reserve) return null

  state.cash -= total
  const restored = SQUERO.replaceTo - current
  state.boat.condition[component] = SQUERO.replaceTo
  loseHistoryForReplacement(state, component)
  return { coins: total, restored }
}

function loseHistoryForReplacement(state: GameState, component: ComponentId): void {
  const hi = state.boat.hi as Partial<Record<ComponentId, number>>
  const current = hi[component]
  if (current === undefined) return
  hi[component] = Math.max(0, current - SQUERO.hiLossPerReplace)
}

export function creditLimitFor(state: GameState): number {
  if (state.reputation.squero <= REPUTATION.distrustedFloor) return 0
  return Math.round(SQUERO.creditBase + (state.reputation.squero / 2) * SQUERO.creditPerRep)
}

export function dayModifierFor(squeroRep: number): number {
  if (squeroRep >= REPUTATION.respectedFloor) return -1
  if (squeroRep <= REPUTATION.distrustedFloor) return 1
  return 0
}

export function canAffordRepair(state: GameState, component: ComponentId): boolean {
  const current = state.boat.condition[component] ?? 100
  if (current < REPLACE_THRESHOLD) {
    const cost = (SQUERO.replaceCost as Partial<Record<ComponentId, number>>)[component]
    return cost !== undefined && state.cash >= Math.round(cost * eraMultiplier(state.era))
  }
  const points = Math.min(SQUERO.repairToThreshold - current, SQUERO.typicalRepairPoints)
  if (points <= 0) return true
  const q = quoteRepair(state.era, 'traditional', component, points, state.reputation.squero)
  if (state.cash >= q.coins) return true
  return creditLimitFor(state) - outstandingTo(state, 'squero') >= q.coins
}

export function installEngine(
  state: GameState,
  mode: 'careful' | 'quick' = 'careful',
  reserve = 0,
): { coins: number; days: number; hiLoss: number } | null {
  if (state.era === 'prologue' || state.era === 'e1') return null
  if (state.boat.hasEngine) return null

  const total = ENGINE.installCost
  if (state.cash - total < reserve) return null

  const days = mode === 'careful' ? ENGINE.carefulInstallDays : ENGINE.quickInstallDays
  const hiLoss = mode === 'careful' ? ENGINE.carefulRiggingHiCost : ENGINE.quickRiggingHiCost

  state.cash -= total
  state.boat.hasEngine = true
  state.boat.condition.engine = 100
  state.boat.hi.rigging = Math.max(0, (state.boat.hi.rigging ?? 100) - hiLoss)
  return { coins: total, days, hiLoss }
}

export { BOAT }
