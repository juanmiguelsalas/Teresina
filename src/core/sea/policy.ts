import type { Action, CatchSize, EmittedEvent, GameState, ZoneId } from '../types.js'
import { RETURN_RESERVE_BLOCKS } from '../balance.js'
import { BLOCKS_PER_DAY, SIZE_VALUE, ZONES, hullPenalty } from './catch.js'
import { travelCost } from './weather.js'
import { type SeaContext, type SeaInput, holdCapacity, seaStep } from './sortie.js'

const DEFAULT_RESERVE = RETURN_RESERVE_BLOCKS

export interface PolicyOptions {
  zone?: ZoneId
  reserveBlocks?: number
  lightenInStorm?: boolean
}

export type Policy = (state: GameState, context: SeaContext) => Action | null

export const defaultPolicy: Policy = (state, _context) => {
  const sortie = state.sortie
  if (!sortie) return null
  if (sortie.phase === 'arrived' || sortie.phase === 'sunk' || sortie.phase === 'stranded') {
    return null
  }

  if (sortie.pendingStorm) return { type: 'STORM_CHOICE', lighten: sortie.hold.length > 0 }

  if (sortie.phase === 'outbound' || sortie.phase === 'return') return null

  if (sortie.currentHaul && sortie.currentHaul.length > 0) {
    return { type: 'SELECT_CATCH', keep: cardsToKeep(state) }
  }

  if (sortie.phase !== 'fishing') return { type: 'RETURN' }

  const home = blocksHome(state)
  const mustReturn =
    sortie.block + home > BLOCKS_PER_DAY ||
    sortie.stamina <= 1 ||
    (state.boat.condition.gear ?? 0) <= 0 ||
    sortie.noMoreHauls === true

  return mustReturn ? { type: 'RETURN' } : { type: 'HAUL' }
}

function blocksHome(state: GameState): number {
  const sortie = state.sortie
  if (!sortie) return 0
  const engine = state.boat.hasEngine && sortie.fuel > 0 && !sortie.engineFailed
  const perUnit = travelCost(sortie.prevailingWind, 'back', {
    engine,
    sailing: !engine,
    sailPenaltyBlocks: 0,
  }).blocks
  return sortie.distanceFromPort * perUnit + (engine ? 0 : DEFAULT_RESERVE)
}

function cardsToKeep(state: GameState): string[] {
  const sortie = state.sortie
  if (!sortie?.currentHaul) return []
  const capacity = holdCapacity(state)
  const { hold: penalty } = hullPenalty(state.boat.condition.hull ?? 100)
  const room = Math.max(0, capacity - penalty - sortie.hold.length)

  return [...sortie.currentHaul]
    .filter((c) => c.card.kind === 'fish')
    .sort((a, b) => valueOf(b) - valueOf(a))
    .slice(0, room)
    .map((c) => c.cardId)
}

function valueOf(hauled: { card: { kind: string; size?: string } }): number {
  if (hauled.card.kind !== 'fish') return 0
  const size = (hauled.card.size ?? 'M') as CatchSize
  return SIZE_VALUE[size] ?? 1
}

export interface SortieRun {
  state: GameState
  emitted: EmittedEvent[]
  actions: Action[]
  arrived: boolean
  steps: number
}

export function runSortie(
  input: SeaInput,
  prep: Extract<Action, { type: 'PREP_SORTIE' }>,
  options: PolicyOptions & { policy?: Policy; maxSteps?: number } = {},
): SortieRun {
  const maxSteps = options.maxSteps ?? 40
  const policy = options.policy ?? defaultPolicy
  const { state } = input
  const emitted: EmittedEvent[] = []
  const actions: Action[] = []

  actions.push(prep)
  emitted.push(...seaStep(input, prep).emitted)

  let steps = 0
  while (steps < maxSteps) {
    const sortie = state.sortie
    if (!sortie) break
    if (sortie.phase === 'arrived' || sortie.phase === 'sunk' || sortie.phase === 'stranded') {
      break
    }

    const action = policy(state, input.context)
    if (!action) break

    actions.push(action)
    emitted.push(...seaStep(input, action).emitted)
    steps += 1
  }

  return {
    state,
    emitted,
    actions,
    arrived: state.sortie?.phase === 'arrived',
    steps,
  }
}

export function zoneDistance(zone: ZoneId): number {
  return ZONES[zone].distance
}
