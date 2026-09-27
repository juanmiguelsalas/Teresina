/**
 * A headless policy: plays a whole sortie with no UI.
 *
 * This exists so the sea table can be run, measured and regression-tested as a
 * loop rather than as a pile of functions. The simulation harness (§14.4) will
 * swap in better policies; this one is deliberately simple and, more
 * importantly, deterministic — it is a pure function of the state, so two runs
 * of the same save take the same decisions.
 *
 * What it decides:
 *   - haul while there is room, blocks and stamina
 *   - keep the valuable fish first, because hold space is the scarce resource
 *   - come home with a couple of blocks in hand
 */
import type { Action, EmittedEvent, GameState, ZoneId } from '../types.js'
import { RETURN_RESERVE_BLOCKS } from '../balance.js'
import { BLOCKS_PER_DAY, ZONES, hullPenalty } from './catch.js'
import { travelCost } from './weather.js'
import { type SeaContext, type SeaInput, holdCapacity, seaStep } from './sortie.js'

/**
 * Blocks the policy keeps in hand beyond the bare cost of getting home.
 *
 * This read 1, on the reasoning that "doubling it does not make the boat safer
 * — it makes the policy turn around before it has fished at all". Measured, the
 * first half of that is wrong and the second is right, and the two of them
 * bracket the number:
 *
 * | margin | sorties in §14.3's 5–8 | stranded |
 * | ------ | ----------------------- | -------- |
 * | 1      | 49.0%                    | 32.9%    |
 * | 2      | 64.9%                    | 22.3%    |
 * | 3      | 73.4%                    | 19.1%    |
 * | 6      | 42.4%                    | 13.7%    |
 *
 * One block cannot cover a turn of the wind when a garbino at strength 3 costs
 * three times a favourable wind, and the boat is out past B7 more than half the
 * time without it. But the margin is a day spent not fishing, so past four the
 * hauls band collapses instead — at 6 the policy returns before it has caught
 * anything. Three is the widest safe day that still leaves the boat time to
 * work, and it is read from `balance.json` because it is a number to tune.
 *
 * **A margin priced per distance unit was tried and is worse.** The reasoning
 * for it is real — §5.3.3 charges a wind turn per unit, so a boat 3 units out
 * stands to lose 3 blocks, not 1 — but it double-counts distance, which the
 * bare `distanceFromPort * perUnit` has already paid. Measured at 1 per unit it
 * gave 61.8% in the blocks band and 25.4% in the hauls band, against this
 * number's 73.4% and 36.5%: it bought `largo` about five points of stranding
 * and charged the inshore and middle grounds far more than that. The sweep is
 * in BALANCE_LOG.md.
 */
const DEFAULT_RESERVE = RETURN_RESERVE_BLOCKS

export interface PolicyOptions {
  /** Work toward this zone, moving outward when the boat is already there. */
  zone?: ZoneId
  /** Extra blocks to keep in hand on top of the estimated cost of the run home. */
  reserveBlocks?: number
  /** Whether to throw crates overboard in a storm. */
  lightenInStorm?: boolean
}

/** A rule that decides the next action from the state alone. */
export type Policy = (state: GameState, context: SeaContext) => Action | null

/**
 * The default policy. Not clever, and deliberately so: a clever policy would
 * hide bugs in the rules behind good decisions.
 *
 * The one thing it does think about is the way home, because that is the
 * decision the forecast exists to inform (§4.2). A boat that hauls until the
 * last block and then finds a garbino on the way back is not a hard day, it is
 * a policy with no look-ahead: the guide's own return table says garbino costs
 * two blocks per unit, and a player reading the sky would have turned around
 * earlier.
 */
export const defaultPolicy: Policy = (state, _context) => {
  const sortie = state.sortie
  if (!sortie) return null
  if (sortie.phase === 'arrived' || sortie.phase === 'sunk' || sortie.phase === 'stranded') {
    return null
  }

  // A storm suspends everything until the choice is answered (§5.2.4).
  if (sortie.pendingStorm) return { type: 'STORM_CHOICE', lighten: sortie.hold.length > 0 }

  if (sortie.phase === 'outbound' || sortie.phase === 'return') return null

  // A haul has been drawn and not yet resolved: keep what fits.
  if (sortie.currentHaul && sortie.currentHaul.length > 0) {
    return { type: 'SELECT_CATCH', keep: cardsToKeep(state) }
  }

  if (sortie.phase !== 'fishing') return { type: 'RETURN' }

  const home = blocksHome(state)
  // Strictly greater, not >=: arriving exactly on B7 is a legal landing.
  const mustReturn =
    sortie.block + home > BLOCKS_PER_DAY ||
    sortie.stamina <= 1 ||
    (state.boat.condition.gear ?? 0) <= 0 ||
    sortie.noMoreHauls === true

  return mustReturn ? { type: 'RETURN' } : { type: 'HAUL' }
}

/**
 * How many blocks the run home is likely to take, plus a margin.
 *
 * Sized off the current wind rather than the worst case, because the wind is
 * re-drawn on every block and a policy that assumes a garbino all day never
 * leaves the harbour. The margin covers one turn of it.
 */
function blocksHome(state: GameState): number {
  const sortie = state.sortie
  if (!sortie) return 0
  // §5.3.3's last row: with the engine running every wind costs one block, so
  // there is nothing to cover and the margin is zero. Reading `engine: false`
  // unconditionally, as this did, made an engine boat size its reserve for a
  // sailboat's run home and turn around early on the trip the engine exists to
  // make possible.
  const engine = state.boat.hasEngine && sortie.fuel > 0 && !sortie.engineFailed
  const perUnit = travelCost(sortie.prevailingWind, 'back', {
    engine,
    sailing: !engine,
    sailPenaltyBlocks: 0,
  }).blocks
  return sortie.distanceFromPort * perUnit + (engine ? 0 : DEFAULT_RESERVE)
}

/** Keep the valuable fish first: hold space is the scarce resource, not fish. */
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

const SIZE_VALUE: Record<string, number> = { S: 1, M: 3, L: 6 }

function valueOf(hauled: { card: { kind: string; size?: string } }): number {
  if (hauled.card.kind !== 'fish') return 0
  return SIZE_VALUE[hauled.card.size ?? 'M'] ?? 1
}

export interface SortieRun {
  state: GameState
  emitted: EmittedEvent[]
  actions: Action[]
  /** True when the policy got the boat home. */
  arrived: boolean
  steps: number
}

/**
 * Run a sortie from prep to arrival using a policy.
 *
 * A step cap, because a policy that loops is a bug in the policy, and an
 * unbounded loop turns that into a hung simulation run rather than a failed
 * assertion. At 8 blocks a day, 40 steps is generous for one day of fishing.
 */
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

/** Distance a zone sits from the port, for policies that compare options. */
export function zoneDistance(zone: ZoneId): number {
  return ZONES[zone].distance
}
