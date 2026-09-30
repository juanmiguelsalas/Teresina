/**
 * §6.2's `e2_engine`, and the Era II refit that follows it.
 *
 * §5.16 describes the engine as a purchase: 180 coins, a choice between the
 * careful squero and the quick mechanic, and a bank loan offered against it.
 * §6.2 puts that purchase in a place — spring 1959, mandatory — and that
 * placement is the whole reason the engine was not measurable end to end
 * before: `installEngine` existed since the engine rules were transcribed and
 * the campaign never called it, so the only way to measure a powered hull was
 * a flag on the harness that fitted an engine no family could ever have bought.
 *
 * The install costs days (§5.16: 5 careful, 2 quick) and days are the scarce
 * thing in a six-day season, so a bot that takes the careful option in spring
 * loses a week of the year to it. That is the trade the guide is making, and a
 * purchase that cost only coins would be a purchase with no decision in it.
 */
import { ENGINE, eraStartYear, livingCost } from '../balance.js'
import { takeLoan } from '../economy.js'
import { installEngine } from '../squero.js'
import { initialBeds } from '../clam.js'
import balance from '../../../balance.json' with { type: 'json' }
import type { GameState } from '../types.js'

/** §5.16's two options, as the guide names them. */
export type EngineMode = 'careful' | 'quick'

export interface EnginePurchase {
  /** 'e2_engine' | 'e2_ice_box' — which §6.2 beat bought this. */
  eventId: string
  mode: EngineMode
  coins: number
  /** Days the yard or the mechanic took, and the season they came out of. */
  days: number
  /** The bank note the install was paid with, if it was paid with one. */
  loanId?: string
  loanAmount: number
  /** §5.7.4: rigging HI the install cost. */
  hiLoss: number
}

/**
 * Has this family already been through the beat? A flag rather than a date
 * comparison, because the beat fires once and the family might decline it.
 */
const offered = (state: GameState): boolean => state.flags.e2EngineSeen === true

/**
 * §6.2's `e2_engine`, offered in the spring Era II opens.
 *
 * The decision is the bot's, because the guide's is the player's and a
 * measurement needs a policy. `careful` is a bot that keeps history —
 * `refusesModern` is the same disposition the guide gives it in §5.7.4 — and
 * `quick` is a bot that would rather have the days. §5.16's rows make the
 * trade explicit: 5 days and rigging HI −5 against 2 days and HI −10.
 */
export function offerEngine(state: GameState, prefersQuick: boolean): EnginePurchase | null {
  if (offered(state)) return null
  if (!isEngineSpring(state)) return null
  state.flags.e2EngineSeen = true
  return fitEngine(state, prefersQuick ? 'quick' : 'careful')
}

/**
 * The spring Era II opens in, which is the only spring the beat is on: §6.2
 * writes it into 1959 and not into 1963 or 1966, and an event that reappears
 * every spring of an era is a rule and not a story beat.
 */
function isEngineSpring(state: GameState): boolean {
  return (
    state.era === 'e2' && state.date.season === 'spring' && state.date.year === eraStartYear('e2')
  )
}

/**
 * §5.16's 180, and the bank loan §6.2 names: "bank loan of 180 over 8
 * seasons".
 *
 * The loan is for the whole 180 and not for the shortfall, which is how §6.2
 * writes it — "bank loan of 180 over 8 seasons" — and the difference is the
 * whole campaign. A loan for the shortfall arrives at the yard, pays the yard
 * and leaves the family with exactly nothing: 32 in the pocket, 148 borrowed,
 * 180 paid, 0 left, and a spring with five days in the yard and no money to
 * mend a net with. The bank paying the yard is what a bank loan *is*, and
 * reading it as top-up finance is what produced 3 sailed days out of 66.
 *
 * A family that has earned the 180 in Era I borrows nothing: `takeLoan`
 * refuses a loan to a household that does not need it, so the same call is
 * both the borrowing path and the paying path.
 *
 * §6.2 calls the decision "mandatory", which is about the beat and not about
 * the arithmetic. The family is offered the engine; a family that cannot make
 * the eight payments is not obliged to sign, and that is the difference between
 * a decision and a script. The test is asked on the numbers the family will
 * actually have, which is the point at which the yard is paid and the pocket
 * is untouched.
 */
export function fitEngine(state: GameState, mode: EngineMode): EnginePurchase | null {
  if (state.boat.hasEngine) return null
  const cost = ENGINE.installCost
  const borrowed = state.cash < cost
  if (borrowed) {
    // §5.12.4's advance: the bank's limit is not the only thing it looks at,
    // and a household already in arrears is not one it lends to. The check is
    // on `strikes` rather than on `amount`, because a note that is written and
    // not yet due is a promise and a note that took a strike is a record.
    if (state.notes.some((n) => n.strikes > 0)) return null
    // §5.12.2: a season of living, held in the pocket, before a term of eight
    // is signed against it. 22.5 a season against 38 of living leaves 15.5 for
    // provisions, mending and everything else, and §5.7.2's 3 gear points a
    // haul at §5.8's 1.5 a point is 22 coins a season of mending. The reserve
    // is one season, not the whole term: the term is paid out of the fishing,
    // and the reserve is what keeps the fishing possible.
    if (state.cash < livingCost(state.era)) return null
  }
  let loanId: string | undefined
  let loanAmount = 0
  if (borrowed) {
    const note = takeLoan(state, {
      creditor: ENGINE.loanCreditor,
      amount: cost,
      dueInSeasons: ENGINE.loanSeasons,
      interestPerSeason: 0,
      instalmentSeasons: ENGINE.loanSeasons,
    })
    if (!note) return null
    loanId = note.id
    loanAmount = cost
  }
  const fitted = installEngine(state, mode)
  if (!fitted) {
    // The yard refused. If the loan is already on the book it stays there: a
    // note is a promise made, and quietly dropping it because the fitting fell
    // through would be the family being relieved of a debt it had taken on.
    return null
  }
  return {
    eventId: 'e2_engine',
    mode,
    coins: fitted.coins,
    days: fitted.days,
    loanId,
    loanAmount,
    hiLoss: fitted.hiLoss,
  }
}

/**
 * §6.2's `e2_ice_box`, offered in the summer Era II opens: 25 coins, hold 12,
 * and §5.6.4's freshness table.
 *
 * The refit is a purchase like the engine and is a decision for the same
 * reason: 25 coins is a day's gross, and a boat that cannot afford it lands
 * its catch a day later at §5.6.4's `noIce` multiplier. A bot that keeps its
 * purse takes it; one that cannot leaves the fish to spoil.
 */
export function offerIceBox(state: GameState): EnginePurchase | null {
  if (state.boat.hasIceBox) return null
  if (state.flags.e2IceBoxSeen === true) return null
  if (
    state.era !== 'e2' ||
    state.date.season !== 'summer' ||
    state.date.year !== eraStartYear('e2')
  ) {
    return null
  }
  state.flags.e2IceBoxSeen = true
  const cost = ENGINE.iceBoxCost
  if (state.cash < cost) return null
  state.cash -= cost
  state.boat.hasIceBox = true
  // §5.16's "Hold after refit: 12 crates". This is the hold the refit buys and
  // not `zones.holdCapacity`, which is the era's table and already reads e2.
  state.boat.hold = ENGINE.iceBoxHold
  return {
    eventId: 'e2_ice_box',
    mode: 'careful',
    coins: cost,
    days: 0,
    loanAmount: 0,
    hiLoss: 0,
  }
}

/** The Era II beats of a dawn, in the order §6.2 lists them. */
export function eraBeats(state: GameState, prefersQuick: boolean): EnginePurchase[] {
  const done: EnginePurchase[] = []
  const engine = offerEngine(state, prefersQuick)
  if (engine) done.push(engine)
  const ice = offerIceBox(state)
  if (ice) done.push(ice)
  // §5.19.1: the dredge conversion is *mandatory* at the start of Era IV, so it
  // is a beat rather than a decision and there is no "decline" branch to write.
  // What is left of the choice is the price: the careful yard's 330 against the
  // quick one's 250, on the same disposition that picks §5.16's install.
  const dredge = offerDredge(state, prefersQuick)
  if (dredge) done.push(dredge)
  return done
}

/**
 * §5.19.1: "Mandatory at the start of Era IV. Cost 250 (careful: 330), bank
 * loan offered. Nets are replaced by a hydraulic dredge."
 *
 * The loan is the point. §5.19.5 has the price of a sack falling all era while
 * the note does not, so a family that converts on credit is paying 250 out of a
 * market that is worth less each chapter-year, and a family that pays cash is
 * not — which is Era IV's trap and the reason the beat is a purchase with days
 * in it rather than a flag flip.
 */
export function offerDredge(state: GameState, prefersQuick: boolean): EnginePurchase | null {
  if (state.flags.e4DredgeSeen === true) return null
  if (state.era !== 'e4' || state.date.season !== 'spring') return null
  if (state.date.year !== eraStartYear('e4')) return null

  const c = balance.clamBeds.conversion as {
    cost: number
    carefulCost: number
    loanAmount: number
    days: number
  }
  const cost = prefersQuick ? c.cost : c.carefulCost
  state.flags.e4DredgeSeen = true

  let loanId: string | undefined
  let loanAmount = 0
  if (state.cash < cost) {
    const note = takeLoan(state, {
      creditor: ENGINE.loanCreditor,
      amount: c.loanAmount,
      dueInSeasons: ENGINE.loanSeasons,
      interestPerSeason: 0,
      instalmentSeasons: ENGINE.loanSeasons,
    })
    // A family that cannot be lent to still gets the conversion: §5.19.1 says
    // mandatory, and a boat that cannot convert would sit on a dead net in a
    // sea with no fish left in it, which is a stuck game rather than a hard one.
    if (note) {
      loanId = note.id
      loanAmount = c.loanAmount
    }
  }
  state.cash = Math.max(0, state.cash - cost)

  state.boat.gearType = 'dredge'
  // §5.19.1: "Nets are replaced by a hydraulic dredge (`gear`)". The dredge
  // *is* the gear component, and it is a new tool in a new place — handing the
  // boat a dredge that inherits three decades of trawl wear is not a reading of
  // the sentence, it is leaving the nets in place under a new name. This is also
  // what makes Era IV reachable at all: `shouldSail` refuses a boat with gear at
  // 0, and every family arrives at 1983 with a net that has been mended to
  // death across three eras.
  state.boat.condition.gear = 100
  // §5.19.2: the beds arrive with the conversion, at their §5.19.2 biomass and
  // §5.19.4's capacity of 1.2x that. A save taken in Era IV carries them, so a
  // campaign closed mid-era resumes the same ground it left.
  state.beds = initialBeds()

  return {
    eventId: 'e4_conversion',
    mode: prefersQuick ? 'quick' : 'careful',
    coins: Math.max(0, cost - loanAmount),
    days: c.days,
    loanId,
    loanAmount,
    hiLoss: 0,
  }
}
