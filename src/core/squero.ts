/**
 * The squero (§5.8).
 *
 * The yard is the answer to wear. §5.7.2 charges the gear 3 points a haul, so a
 * season of fishing spends the whole net — and without somewhere to replace it
 * a campaign is arithmetically unwinnable from the second week on, whatever the
 * player does. This module is therefore not a nicety: it is the other half of
 * the wear rule, and the two have to be read together.
 *
 * Two things this does not do yet, both declared rather than faked:
 *   - shipworm and the winter haul-out (§5.8) are a spring event hook, and the
 *     event engine does not exist;
 *   - historical integrity is not touched by a repair, which is the whole point
 *     of the traditional/quick split and is implemented as a no-op on `hi`
 *     rather than as a stub that pretends to lower it.
 */
import { BOAT, ENGINE, REPUTATION, SQUERO } from './balance.js'
import type { ComponentId, EraId, GameState } from './types.js'

export type RepairMode = 'traditional' | 'quick'

export interface RepairQuote {
  /** Coins for `points` on `component`. */
  coins: number
  /** Days the boat is unavailable. Traditional work ties the boat up. */
  days: number
  /** A traditional repair leaves HI alone; a quick one costs it. */
  hiLoss: number
}

/** §5.8: the master's multiplier rises era by era (Gigi, Dario, then home). */
export function eraMultiplier(era: EraId): number {
  return SQUERO.eraMultiplier[era] ?? 1
}

/**
 * Price a repair.
 *
 * §5.8 quotes 1.5 coins a point traditional and 0.8 quick, ×1.0 to ×2.0 by era.
 * A quick repair is 9% dearer per point than the traditional one but costs no
 * days, which is the trade the guide is actually making: money against time,
 * and against historical integrity.
 */
export function quoteRepair(
  era: EraId,
  mode: RepairMode,
  component: ComponentId,
  points: number,
  /** The squero's opinion of this boat, for §5.14's day modifier. */
  squeroRep = 50,
): RepairQuote {
  const rate = mode === 'traditional' ? SQUERO.traditionalPerPoint : SQUERO.quickPerPoint
  // §5.14's squero column: priority at 70 is a day less, distrust at 30 is a
  // day more. Only the traditional quote carries days — a quick repair is the
  // same-day slot, and a yard cannot make a day shorter than itself. Defaulted
  // to 50 so a caller without a state still gets the old, neutral quote; every
  // caller in the core passes the real one.
  const priority = mode === 'traditional' ? dayModifierFor(squeroRep) : 0
  const days =
    mode === 'traditional' ? Math.max(1, Math.ceil(points / SQUERO.daysPerPoints) + priority) : 0
  // Era IV caps how much a yard will do in one season (§5.8).
  const cap = era === 'e4' ? SQUERO.e4MaxPointsPerSeason : Number.POSITIVE_INFINITY
  const done = Math.min(points, cap)
  return {
    coins: Math.round(rate * eraMultiplier(era) * done),
    days,
    // §5.7.4: "-ceil(points repaired / 10)". The ceiling is part of the rule and
    // not a rounding detail — a 5-point mend costs a point of history, not
    // half of one, and 0 would mean a quick mend was free and the
    // traditional/quick trade did not exist.
    hiLoss: mode === 'quick' ? Math.ceil(done / SQUERO.hiLossPerPoints) : 0,
  }
}

/** §5.8: a new net is 15 coins and puts the gear back to 100. */
export function netCost(era: EraId): number {
  return Math.round(SQUERO.newNet * eraMultiplier(era))
}

/**
 * The yard will not work below this, whatever the player can pay (§5.7.3).
 *
 * §5.8's table writes it as "Replace component (condition < 20)", and it is the
 * floor of what the yard *offers* rather than the whole of when it is worth
 * taking. §5.8 prices a mend at 1.5 a point and a substitute at a flat 15, so
 * from condition 62 down the guide's own two prices say replace, and a family
 * that mends there is paying more for less. That is arithmetic on the table
 * rather than a number of ours — 72 − 15/1.5, with 72 the level a mend
 * restores — so it is not a second threshold in the rules but a *reading* of
 * them, and the caller that has compared the two prices is the one that passes
 * it down as `below`. Every other caller keeps 20.
 */
export const REPLACE_THRESHOLD = SQUERO.replaceThreshold

/**
 * Mending on credit (§5.8).
 *
 * This is not a convenience. §5.7.2 spends 15 gear points on a full day of
 * hauling and §5.8 charges 1.5 a point to put them back, so a working boat needs
 * 20-odd coins of mending every second day. A family that has just paid living
 * costs and a cambiale can easily be under that with a dead net and no way to
 * earn: the boat cannot fish, so it can never repay. Credit is the only exit the
 * guide offers, and without it a campaign has a terminal state no decision
 * reaches — the run simply stops earning.
 *
 * The cambiale itself is written by the caller's economy module, because that is
 * where notes live; this function only decides whether the yard would extend
 * them, and mends the boat.
 */
export function repairOnCredit(
  state: GameState,
  input: { component: ComponentId; points: number; mode: RepairMode; reserve?: number },
): { credit: number; points: number } | null {
  const current = state.boat.condition[input.component] ?? 100
  const points = Math.min(input.points, 100 - current)
  if (points <= 0) return null

  const q = quoteRepair(state.era, input.mode, input.component, points, state.reputation.squero)
  if (q.coins <= 0 || squeroCreditAvailable(state) < q.coins) return null
  // The paid path's reserve, honoured here too. §5.8's cambiale is due next
  // season and §5.12.3 charges living costs *before* the cambiali, so a
  // household that borrows what it was keeping for the rent arrives at the
  // settlement unable to pay either. Borrowing is not a way around the
  // reserve; it is the same expense with the interest left on.
  if (state.cash - q.coins < (input.reserve ?? 0)) return null

  state.boat.condition[input.component] = current + points
  return { credit: q.coins, points }
}

/** Coins already owed to one creditor, so a limit is a running total. */
function outstandingTo(state: GameState, creditor: string): number {
  let sum = 0
  for (const note of state.notes) {
    if (note.creditor === creditor) sum += note.amount
  }
  return sum
}

/** How much more the yard will lend, whatever the repair is for. */
export function squeroCreditAvailable(state: GameState): number {
  return creditLimitFor(state) - outstandingTo(state, 'squero')
}

/**
 * A new net on credit.
 *
 * The counterpart to `repairOnCredit` for a component that has fallen past the
 * point where mending it back to 70 costs more than replacing it. A gear at 15
 * needs 55 points back, which at 1.5 a point is 83 coins against a 15-coin net,
 * so the expensive repair is not a cheaper way to avoid buying one.
 */
export function replaceOnCredit(
  state: GameState,
  component: ComponentId,
  reserve = 0,
  below = REPLACE_THRESHOLD,
): { credit: number } | null {
  const current = state.boat.condition[component] ?? 100
  if (current >= below) return null
  const cost = (SQUERO.replaceCost as Partial<Record<ComponentId, number>>)[component]
  if (cost === undefined) return null
  const total = Math.round(cost * eraMultiplier(state.era))
  if (total > squeroCreditAvailable(state)) return null
  // §14.1's "pays notes first" is right about a *mend* and wrong about a
  // *replacement*, and the difference is what the reserve is protecting.
  //
  // A mend is an improvement to something the family still has: skipping it
  // costs wear, not income. A replacement is the only purchase that turns a
  // dead net back into an earning one, and §5.7.3's "gear 0 = cannot haul"
  // means a family without it earns nothing at all, ever, so the reserve can
  // never talk it out of the one purchase that ends the shortfall.
  //
  // The numbers are not close. Cautious holds two seasons of living back — 60
  // coins in Era I — so the reserve wanted 75 in hand before it would sell a
  // 15-coin net, and a season earns 77-126. A careful family could therefore
  // neither mend nor buy, in a year when the guide's opening debt is 144 and
  // the ground is worth fishing. Holding the reserve against the net does not
  // protect the notes; it guarantees the notes are never paid, because the
  // income that pays them is the income the reserve just prevented.
  //
  // So the reserve is not applied here, and the credit limit is the only limit
  // on this purchase. That is not a loosening of §14.1: a mend still respects
  // the reserve above, so a household that owes 150 and holds 200 mends nothing
  // and buys its net.
  void reserve

  state.boat.condition[component] = SQUERO.replaceTo
  // On credit or not, the plank in the boat is a new one. Charging the history
  // only on the paid path would make borrowing a way to keep the original.
  loseHistoryForReplacement(state, component)
  return { credit: total }
}

/**
 * Apply a repair.
 *
 * Returns the coins spent, or null when the work is not possible: no cash, the
 * component is already sound, or the yard is closed. A squero that silently
 * repairs nothing is how a campaign ends with a dead boat and no explanation.
 */
export function repair(
  state: GameState,
  input: { component: ComponentId; points: number; mode: RepairMode; reserve?: number },
): { coins: number; points: number; days: number } | null {
  const current = state.boat.condition[input.component] ?? 100
  const points = Math.min(input.points, 100 - current)
  if (points <= 0) return null

  const q = quoteRepair(state.era, input.mode, input.component, points, state.reputation.squero)
  // `reserve` is the money the caller is not willing to spend, which for a
  // household is the season's living costs. A boat mended with the rent money
  // is a boat that fishes beautifully and then cannot pay a cambiale.
  if (state.cash - q.coins < (input.reserve ?? 0)) return null

  state.cash -= q.coins
  state.boat.condition[input.component] = current + points

  // A traditional repair is invisible on the boat's history; a quick one is
  // not, and the guide's whole point is that this is a real difference. Paint
  // and gear are not historic fabric, so HI does not track them at all.
  const hiKey = input.component as keyof GameState['boat']['hi']
  if (q.hiLoss > 0 && hiKey in state.boat.hi) {
    state.boat.hi[hiKey] = Math.max(0, state.boat.hi[hiKey] - q.hiLoss)
  }
  return { coins: q.coins, points, days: q.days }
}

/**
 * Replace a component that has fallen below the threshold (§5.8).
 *
 * A replacement is the expensive answer: it puts the component to 90, not 100,
 * and it is the only way back from under 20 where wear effects bite hardest.
 */
export function replaceComponent(
  state: GameState,
  component: ComponentId,
  reserve = 0,
  below = REPLACE_THRESHOLD,
): { coins: number; restored: number } | null {
  const current = state.boat.condition[component] ?? 100
  if (current >= below) return null
  // Paint and engine are replaced by a different service, or not at all in
  // Era I, so the table simply has no row for them.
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

/**
 * §5.7.4: "Traditional replacement | -6".
 *
 * A replacement puts a new plank where the original one was, and the boat's
 * history is the list of what is still hers. The rule was transcribed and inert
 * — `replaceComponent` and `replaceOnCredit` restored condition and left `hi`
 * untouched, so a family could buy its way out of any HI loss by replacing
 * instead of mending, which inverts the whole point of the traditional/quick
 * split: the expensive option was also the one that cost nothing.
 *
 * Gear is a consumable and paint has no row in `replaceCost`, so for those the
 * check simply does not fire.
 */
function loseHistoryForReplacement(state: GameState, component: ComponentId): void {
  const hi = state.boat.hi as Partial<Record<ComponentId, number>>
  const current = hi[component]
  if (current === undefined) return
  hi[component] = Math.max(0, current - SQUERO.hiLossPerReplace)
}

/** §5.8: the yard takes unpaid work up to its credit limit, as a cambiale. */
export function creditLimitFor(state: GameState): number {
  // §5.14's distrusted column: "Credit 0". A curve that got small would lend a
  // distrusted boat 15 coins here and 12 there, which is credit with a hedge;
  // the table says the yard stops lending. The line was harmless while the
  // squero's opinion could not move, and the fleet's floor made the same
  // change for the same reason.
  if (state.reputation.squero <= REPUTATION.distrustedFloor) return 0
  // §5.8 writes "40 + squeroRep/2", and the guide's literal line (65 coins at
  // rep 50) measured outside both §14.3 bands it feeds — wider credit is
  // exactly what keeps greedy's boat alive and cautious's notes unpaid. The
  // shipped coefficient is 0.5 (53 at rep 50), the same measured departure as
  // era1.notes; the sweep is in BALANCE_LOG.md and squero.$creditLine.
  return Math.round(SQUERO.creditBase + (state.reputation.squero / 2) * SQUERO.creditPerRep)
}

/**
 * §5.14's squero column, read as days on the quote.
 *
 * At or above 70 the yard gives this boat priority — "traditional repair time
 * −1 day" — and at or below 30 the work takes a day more. The quote is the one
 * place the days are counted, so this is the one place the standing can be
 * read; a rule living anywhere else would be a rule the quote did not show,
 * and the player would be paying for days the screen never mentioned.
 */
export function dayModifierFor(squeroRep: number): number {
  if (squeroRep >= REPUTATION.respectedFloor) return -1
  if (squeroRep <= REPUTATION.distrustedFloor) return 1
  return 0
}

/**
 * What the yard would charge, and whether it is affordable right now.
 *
 * The bots ask this before deciding to sail, not after: a boat that cannot be
 * repaired should stop going out, and the decision has to be makeable on the
 * morning it is taken.
 */
export function canAffordRepair(state: GameState, component: ComponentId): boolean {
  const current = state.boat.condition[component] ?? 100
  if (current < REPLACE_THRESHOLD) {
    const cost = (SQUERO.replaceCost as Partial<Record<ComponentId, number>>)[component]
    return cost !== undefined && state.cash >= Math.round(cost * eraMultiplier(state.era))
  }
  const points = Math.min(SQUERO.repairToThreshold - current, SQUERO.typicalRepairPoints)
  if (points <= 0) return true
  const q = quoteRepair(state.era, 'traditional', component, points, state.reputation.squero)
  // Cash or credit: the yard is the one place in the game that will lend
  // against work in hand, so "can I afford this" is not only about coins.
  if (state.cash >= q.coins) return true
  return creditLimitFor(state) - outstandingTo(state, 'squero') >= q.coins
}

/**
 * §5.16: fit the engine. 180 coins, and the two options trade time against the
 * boat's rigging history.
 *
 * The guide's careful option is the squero at 5 days and rigging HI −5, the
 * quick one a mechanic at 2 days and HI −10 (§5.7.4). That is the same shape as
 * every other commission in §5.8, and the same trade: a family short on days
 * pays in the boat's history instead.
 *
 * The engine is Era II, so `prelude` and the three Era I years cannot fit one —
 * §5.16's title says so and the campaign starts in 1948. The function says so
 * too rather than accepting an install the era rules forbid.
 */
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
  // §5.16: an engine condition is its own thing, and it starts whole. The
  // failure chance of §5.7.3 reads it, so a fresh install fails rarely and a
  // worn one fails often — which is the whole reason to maintain it.
  state.boat.condition.engine = 100
  state.boat.hi.rigging = Math.max(0, (state.boat.hi.rigging ?? 100) - hiLoss)
  return { coins: total, days, hiLoss }
}

export { BOAT }
