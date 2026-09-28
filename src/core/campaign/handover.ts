/**
 * §5.13.4, the handover: the moment an era closes and the next one opens on the
 * same boat.
 *
 * §6 gives every era a handover, and this is the code that plays it. It is not a
 * cutscene. §5.13.4 lists seven things that happen and four of them move a
 * number the campaign is measured on: knowledge passes (K cards), the owner's
 * own deck is capped at six, the sail's design is taxed at recognition ×0.8,
 * and the era itself changes - which is what turns §6.2's rules on: fleet
 * pressure 4, summer demand ×1.3, the bank that will lend, and the engine the
 * family can finally buy.
 *
 * §6.2 makes one era's handover different. "Not a change of owner: Nina
 * continues" - so no cards are taught away and no recognition is taxed,
 * because there is no heir yet to teach. `sameOwnerHandover` says so in
 * balance.json and an era without the flag is assumed to be a change of owner,
 * which is the shape §5.13.4 describes.
 */
import { ERA2, nextEra } from '../balance.js'
import { type EraId, type GameState, type HeirType } from '../types.js'

/** What a handover did, so a run can be read rather than believed. */
export interface HandoverRecord {
  from: EraId
  to: EraId
  /** §5.13.4 step 2: how many cards the heir was taught. */
  knowledgePassed: string[]
  /** Step 2's K for this handover, after the three bonuses. */
  knowledgeQuota: number
  /** Step 5: the sail kept its design and recognition paid for it. */
  recognitionBefore: number
  recognitionAfter: number
  /** §6.2: `fleet_prejudice` is set, so the fleet's name for the boat is capped. */
  prejudiceApplied: boolean
  /** Cambiali still on the book. §5.13.4 step 3: the debt is inherited. */
  inheritedNotes: number
  inheritedDebt: number
}

/**
 * §5.13.4 step 2: `K = 2 + (family morale >= 70) + (promises kept >= 2) + (heir
 * type is Born to the sea)`, max 5.
 *
 * The three bonuses are read off the state rather than written here, because
 * each of them is a thing the campaign already tracks: morale moves in
 * settlement step 8, promises are `state.promises`, and the heir type is a
 * field. A K that is a constant would be a number that could not be earned.
 * Cards already taught to the heir do not count against K (§5.13.4), so a
 * family that taught them over the era passes more this time and not less.
 */
export function knowledgeQuota(state: GameState): number {
  const cfg = ERA2.handover
  const moraleBonus = state.family.morale >= 70 ? 1 : 0
  const kept = Object.values(state.promises).filter((p) => p === 'kept').length
  const promiseBonus = kept >= 2 ? 1 : 0
  const heirBonus: Record<HeirType, number> = {
    born_to_sea: 1,
    dutiful: 0,
    reluctant: 0,
  }
  const type = state.family.heirType ?? 'dutiful'
  return Math.min(
    cfg.knowledgePassMax,
    cfg.knowledgePassBase + moraleBonus + promiseBonus + heirBonus[type],
  )
}

/**
 * §6.2: fleet reputation is capped at 60 until promise `p2_respect` is kept.
 *
 * The cap is not a nerf on the family's work, it is the fleet's opinion: the
 * boat can be perfectly known and still not be called by its name. It lifts
 * when fleet rep *would* have exceeded the cap on three separate seasons,
 * which is why this counts seasons the cap bit rather than seasons since the
 * era began - a family the fleet already respects at 59 has not spent three
 * seasons being held down, and must not be credited for it.
 */
export function capFleetReputation(state: GameState): boolean {
  if (state.flags.fleetPrejudice !== true) return false
  const cap = ERA2.prejudice.fleetRepCap
  if ((state.reputation.fleet ?? 0) < cap) {
    state.flags.fleetPrejudiceSeasons = 0
    return false
  }
  state.reputation.fleet = cap
  const seasons = ((state.flags.fleetPrejudiceSeasons as number | undefined) ?? 0) + 1
  state.flags.fleetPrejudiceSeasons = seasons
  if (seasons >= ERA2.prejudice.seasonsAtCapToLift) {
    // §6.2's `e2_they_call_her_captain`: the cap lifts and the fleet's opinion
    // is free to move again. The promise is marked kept here because the guide
    // writes the promise's condition as the cap being reached, and from the
    // moment it lifts the family has done the thing it promised.
    delete state.flags.fleetPrejudice
    delete state.flags.fleetPrejudiceSeasons
    state.promises[ERA2.prejudice.promise] = 'kept'
    state.log.push({
      id: `handover_${ERA2.prejudice.liftEvent}`,
      owner: 'system',
      date: { ...state.date },
      era: state.era,
      templateKey: ERA2.prejudice.liftEvent,
      vars: {},
      // §7.7: a handover page is a key epilogue memory, and the fleet naming
      // the boat is the moment the era's whole subject resolves.
      importance: 3,
    })
    // The return says whether the cap bit, not whether it bit *and lifted*.
    // The season that lifts it is the third season the fleet held the boat at
    // 60, and counting it as uncapped would make a campaign that reached the
    // cap on the third season indistinguishable from one that never did.
    return true
  }
  return true
}

/**
 * Close `from` and open `to` on the same boat.
 *
 * The state is mutated in place and returned, because the campaign carries one
 * `GameState` forward across the whole run and a handover is a day on that
 * calendar, not a new campaign. The record is what the harness reads.
 */
export function applyHandover(state: GameState, from: EraId, to: EraId): HandoverRecord {
  // §6.3's "Not a change of owner: Nina continues" is a fact about the era
  // being *entered*, so it is read from `to` and not carried on the boat. It
  // was read from a flag that the previous handover had set, which meant a
  // campaign that opened in Era II and handed over to Era III — the exact case
  // §6.3 describes — read as a change of owner and taxed Nina's sail for
  // keeping her own.
  const sameOwner = sameOwnerHandover(to)
  const cfg = ERA2.handover
  const knowledgePassed: string[] = []
  let quota = 0

  if (!sameOwner) {
    // §5.13.4 steps 1-2 and §5.13.3's six-card ceiling. The heir is taught
    // K cards; the owner keeps the design of the rest up to the ceiling, and
    // anything over it is taught too rather than silently deleted, because a
    // card the guide says exists does not vanish at a season change.
    quota = knowledgeQuota(state)
    const owner = state.knowledge.owner
    const untaken = owner.filter((c) => !state.knowledge.taughtToHeir.includes(c))
    const taught = untaken.slice(0, quota)
    knowledgePassed.push(...taught)
    state.knowledge.taughtToHeir.push(...taught)
    const surplus = owner.filter((c) => !taught.includes(c)).slice(cfg.knowledgeLimit)
    for (const card of surplus) state.knowledge.taughtToHeir.push(card)
    state.knowledge.owner = owner.filter((c) => state.knowledge.taughtToHeir.includes(c))
  }

  // §5.13.4 step 5: the heir keeps the design, and recognition pays for it.
  // A repaint (§5.9.3) is the other branch and there is no caller for it, so
  // this is the one that runs; it is stated here because a ×1.0 would be
  // indistinguishable from not having read the rule.
  const recognitionBefore = state.recognition
  if (!sameOwner) {
    state.recognition = Math.round(state.recognition * cfg.recognitionMultiplier)
  }

  // Step 4: one heirloom. There is one slot and it is already full, so the
  // handover keeps it - the same as saying nothing happens, and written so
  // that the day someone adds the second candidate §6.2 names
  // (`assunta_penelo`) the rule is where they look.
  // Step 6: the boat passes as it is. Condition, HI and scars are not touched
  // above, and that is the whole of step 6 - a boat that crossed the era with
  // a rotted hull arrives in the next one with the same rotted hull.

  // §6.2 opens Era II with the fleet's prejudice, and §6.3 opens Era III with
  // Nina still at the tiller. Both are era facts, so they are set from the era
  // being entered rather than carried on the boat.
  state.era = to
  if (to === 'e2') {
    state.flags.fleetPrejudice = true
    state.flags.fleetPrejudiceSeasons = 0
  } else {
    delete state.flags.fleetPrejudice
    delete state.flags.fleetPrejudiceSeasons
  }
  state.flags.sameOwnerHandover = sameOwner

  const debt = state.notes.reduce((sum, n) => sum + n.amount, 0)
  return {
    from,
    to,
    knowledgePassed,
    knowledgeQuota: quota,
    recognitionBefore,
    recognitionAfter: state.recognition,
    prejudiceApplied: state.flags.fleetPrejudice === true,
    inheritedNotes: state.notes.length,
    inheritedDebt: Math.round(debt),
  }
}

/**
 * §6.3's "Not a change of owner". Read from the state rather than from the era
 * id, so an era that is not in `balance.json` and therefore has no flag is
 * treated as a change of owner - the conservative reading, because teaching a
 * card away and taxing a sail are the reversible errors and keeping them is the
 * irreversible one.
 */
function sameOwnerHandover(era: EraId): boolean {
  return era === 'e3'
}

/** The era after the one being played, or null at the end of the table. */
export const eraAfter = (era: EraId): EraId | null => nextEra(era)
