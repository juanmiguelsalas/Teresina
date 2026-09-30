/**
 * The economy (§5.12) and the fishing grounds (§5.5).
 *
 * Owns no RNG stream. Every number here is arithmetic on state the sea table
 * and the market already produced, which is what makes a season settlement
 * reproducible: two campaigns that fished the same water settle the same way.
 *
 * The settlement order in §5.12.3 is explicit and load-bearing — unpaid living
 * costs become an overdue note *before* the cambiali are due, so a bad season
 * compounds. Following it in a different order would quietly change who gets
 * seized, and that is the target §14.3 measures.
 */
import {
  BALANCE,
  BANK,
  BOAT,
  ECONOMY,
  ENGINE,
  RECOGNITION,
  REPUTATION,
  clamp,
  fleetPressure,
  livingCost,
  wearPerSeasonIdle,
} from './balance.js'
import { netCost, squeroCreditAvailable } from './squero.js'
import type {
  Cambiale,
  ComponentId,
  EmittedEvent,
  EraId,
  GameState,
  Season,
  SeizureLoss,
} from './types.js'

export interface SettlementReport {
  /** What the season cost and where it went, in the order §5.12.3 gives. */
  steps: SettlementLine[]
  livingPaid: number
  notesPaid: number
  interestCharged: number
  /** True when every cambiale was settled in full. §14.3 measures this. */
  paidAllNotes: boolean
  /** Notes still outstanding, due or not. A ten-note book is ten until paid. */
  outstandingNotes: number
  /** Notes that took a strike this season. §14.3 measures this. */
  overdueNotes: number
  seized: boolean
  bankAfter: Record<string, number>
  net: number
  /**
   * §5.14: what the season did to the fleet's opinion, and why.
   *
   * §4.2.4 lists "reputation changes" among the things the season summary shows
   * and there was nothing to show: the number drifted 2 toward 50 forever and
   * that was the whole of it. Carried on the report rather than recomputed by
   * the view, because the tally that produced it is spent at step 7 and a
   * summary that had to guess would be a summary that guessed.
   */
  fleet: FleetStanding
  /** The fleet's opinion after step 7, for the summary §4.2.4 asks for. */
  fleetRepAfter: number
  /**
   * The counter's opinion after step 7, on the same terms as `fleetRepAfter`:
   * the harness records one number per season, and a column that only ever
   * reports the final value cannot say whether the thresholds were ever met.
   */
  pescheriaRepAfter: number
  /** The piazza's opinion after step 7, on the same per-season series. */
  villageRepAfter: number
  /** The harbour's opinion after step 7, on the same per-season series. */
  capitaneriaRepAfter: number
  /** The hotels' opinion after step 7, on the same per-season series. */
  hoteliersRepAfter: number
  /**
   * §5.14's squero column judged over the same season, for the same summary.
   *
   * The yard's opinion is not the fleet's wearing another name: it is earned at
   * the counter and lost on the cambiali, so the report carries its own line
   * rather than folding it into `fleet`'s. Squero's rep after step 7 is
   * `state.reputation.squero` itself; the drift applies to it like any other
   * faction.
   */
  squero: YardStanding
  /** §5.14's pescheria column over the same season, on the same terms. */
  pescheria: CounterStanding
  /** §5.14's village column over the same season, on the same terms. */
  village: VillageStanding
  /** §5.14's capitaneria column over the same season, on the same terms. */
  capitaneria: PortStanding
  /** §5.14's hoteliers column over the same season, on the same terms. */
  hoteliers: PortStanding
}

export interface SettlementLine {
  step: string
  amount: number
  detail?: string
}

// ---------------------------------------------------------------------------
// Cambiali (§5.12.4)
// ---------------------------------------------------------------------------

export interface TakeLoanInput {
  creditor: string
  amount: number
  /** Seasons until it is due. 1 for every Era I source. */
  dueInSeasons: number
  interestPerSeason: number
  /**
   * §5.8's unpaid work, as against §5.16's loan: a cambiale the family owes
   * for something it has already received, rather than one whose proceeds it is
   * waiting on.
   *
   * The two are the same shape and not the same transaction. §5.16's engine
   * loan hands the family 180 coins and starts the clock; §5.8's credit line
   * lets the yard do a mend or sell a net now and bill for it next season, so
   * the money is already spent on the boat and only the *payment* is deferred.
   * Crediting a bill is how a household ends a visit to the counter with a
   * wound boat and a full purse, which is the defect this flag closes.
   */
  bill?: boolean
  /**
   * §5.16's "over 8 seasons": pay this one back in this many equal
   * instalments, one a season, instead of all at maturity. Omitted for the
   * Era I sources, which are single payments.
   */
  instalmentSeasons?: number
}

/**
 * Note ids come from the notes already on the book, not from a module counter.
 *
 * A counter would be a second source of randomness living outside the save: load
 * a game in a fresh session and the counter starts at zero again, so the same
 * action produces `cambiale_1` twice. Two notes with the same id settle as one,
 * and the campaign's balance silently diverges from the run that saved it.
 * Scanning the book makes the id a function of state, which is the only place
 * it can come from.
 */
function nextNoteId(state: GameState): string {
  let max = 0
  for (const note of state.notes) {
    const n = Number.parseInt(note.id.replace(/^cambiale_/, ''), 10)
    if (Number.isFinite(n) && n > max) max = n
  }
  return `cambiale_${max + 1}`
}

export function takeLoan(state: GameState, input: TakeLoanInput): Cambiale | null {
  const limit = creditLimit(state, input.creditor)
  if (limit <= 0) return null
  if (input.amount > limit) return null
  if (state.cash >= input.amount) return null // the guide's bots only borrow when short
  return writeNote(state, input)
}

/**
 * Write the cambiale, and credit the pocket. `takeLoan` without the opinion on
 * whether the family *should* borrow.
 *
 * Split out because the guard above is a policy about a decision and this is a
 * fact about a transaction. §5.8's yard does the work first and bills after:
 * `repairOnCredit` and `replaceOnCredit` put the component back before the note
 * exists, so a caller that has already had the work done must be able to write
 * the debt even when the pocket could have covered it. Reading the two as one
 * call conflated "would this family choose to borrow" with "is this family
 * owed", and a family holding 40 coins got a free net on every visit — six in
 * a row in the probe, with §5.8's credit line never moving off its full 53. The
 * `bill` flag then separates the two shapes of debt, so a cambiale written for
 * work already done does not pay the family for it.
 *
 * The credit-limit check stays in `takeLoan`: that is a limit on what a lender
 * will *extend*, and the yard's own paths check the same limit in
 * `squeroCreditAvailable` before doing any work, so nothing reaches here that was
 * already outside the line.
 *
 * `bill: true` is §5.8's unpaid work rather than §5.16's loan, and it is the
 * difference between a cambiale and a hole. A loan pays the family: the boat
 * gets its engine and the pocket gets 180 coins, and the debt is against money
 * the family will never see again. A bill does the opposite — the work is in the
 * boat now and the payment is next season, so the pocket must come out of the
 * visit unchanged. Crediting a bill makes the yard pay the customer: a mend
 * taken on credit for 30 coins left a household 30 richer than it arrived, and
 * every careful family that ever mended on credit was handed the price of the
 * mend. Measured on Era I, 8 families x 500 runs, it was worth 40 coins a year
 * of unspent income to the family that mended most, which is most of the reason
 * the careful household ended Era I with twice the reckless one's purse.
 */
export function writeNote(state: GameState, input: TakeLoanInput): Cambiale {
  const note: Cambiale = {
    id: nextNoteId(state),
    creditor: input.creditor,
    amount: input.amount,
    issuedSeason: state.date.season,
    issuedYear: state.date.year,
    dueInSeasons: input.dueInSeasons,
    interestPerSeason: input.interestPerSeason,
    instalments: input.instalmentSeasons
      ? { seasons: input.instalmentSeasons, paid: 0 }
      : undefined,
    strikes: 0,
  }
  state.notes.push(note)
  if (input.bill !== true) state.cash += input.amount
  return note
}

/**
 * §6.1: the boat arrives carrying ten notes, one coming due each season from
 * Summer 1948.
 *
 * Ten instruments, ten maturities, all issued on the same day — which is why
 * they carry an explicit `due` rather than a term. A note due in summer 1948 is
 * unpaid at that settlement, so it takes a strike; the summer 1949 note is not
 * yet due and is untouched. That is the difference between a schedule and a
 * cliff, and the guide is describing a schedule.
 */
export function seedBoatNotes(
  state: GameState,
  spec: { count: number; amount: number; creditor: string; firstDue?: Season },
): Cambiale[] {
  const first = spec.firstDue ?? 'summer'
  const firstIndex = state.date.year * SEASON_ORDER.length + SEASON_ORDER.indexOf(first)
  const made: Cambiale[] = []
  for (let i = 0; i < spec.count; i++) {
    const dueIndex = firstIndex + i
    const note: Cambiale = {
      id: nextNoteId(state),
      creditor: spec.creditor,
      amount: spec.amount,
      issuedSeason: state.date.season,
      issuedYear: state.date.year,
      dueInSeasons: 0,
      due: {
        season: SEASON_ORDER[dueIndex % SEASON_ORDER.length]!,
        year: Math.floor(dueIndex / SEASON_ORDER.length),
      },
      interestPerSeason: 0,
      strikes: 0,
    }
    made.push(note)
    state.notes.push(note)
  }
  return made
}

/** §5.12.4: the pescheria advance is 40; the squero's limit scales with rep. */
export function creditLimit(state: GameState, creditor: string): number {
  const c = ECONOMY.credit
  switch (creditor) {
    case 'pescheria':
      // §5.14's pescheria column: "Advance limit 60" when respected, "Advance
      // unavailable" when distrusted. The distrusted half is the yard's "Credit
      // 0" in the counter's handwriting: a wall, not a curve with a hedge.
      if (state.reputation.pescheria <= REPUTATION.distrustedFloor) return 0
      if (state.reputation.pescheria >= REPUTATION.respectedFloor) {
        return c.pescheria.respectedLimit
      }
      return c.pescheria.limit
    case 'squero':
      return Math.round(c.squero.limitBase + (state.reputation.squero / 2) * c.squero.limitPerRep)
    case 'partner':
      return state.partnership === undefined || state.era === 'e3' || state.era === 'e4'
        ? 0
        : c.partner.limit
    case 'bank': {
      if (state.era === 'e1' || state.era === 'prologue') return 0
      const dredgeLoan =
        (BALANCE.clamBeds?.conversion as { loanAmount?: number } | undefined)?.loanAmount ?? 0
      return state.era === 'e4' ? Math.max(c.bank.limitMin, dredgeLoan) : c.bank.limitMin
    }
    default:
      return 0
  }
}

/**
 * Is this note payable at the settlement for `season`/`year`?
 *
 * `seasonsBetween(due, settlement)` is the settlement's index minus the due
 * date's index: 0 on the due date, positive after, negative before. Payable at
 * 0 or later, never before. Getting that sign wrong matures the whole book at
 * the first settlement, because every future note reads as already due.
 */
export function noteIsDue(note: Cambiale, season: Season, year: number): boolean {
  // §5.16's amortised loan: every season is a due date until the term is paid
  // out. Read before the explicit `due`, because a note that is being paid in
  // instalments has no single maturity to read.
  if (note.instalments) {
    if (note.instalments.paid >= note.instalments.seasons) return false
    return seasonsBetween(note.issuedSeason, note.issuedYear, season, year) >= 0
  }
  if (note.due) {
    return seasonsBetween(note.due.season, note.due.year, season, year) >= 0
  }
  return seasonsBetween(note.issuedSeason, note.issuedYear, season, year) >= note.dueInSeasons
}

/**
 * What one season's payment on an amortised note is: the balance spread over
 * the seasons that are left, so the last payment is whatever is still owed
 * rather than a rounding remainder.
 */
function instalmentDue(note: Cambiale): number {
  if (!note.instalments) return note.amount
  const left = note.instalments.seasons - note.instalments.paid
  return Math.round((note.amount / left) * 100) / 100
}

/**
 * What the household still owes on the boat, due this season or already late.
 *
 * §14.1's cautious bot "pays notes first", and the honest reading of that is
 * not a change to the settlement — §5.12.3 already takes the cambiali in their
 * order — but a rule about what the household is willing to spend on anything
 * else. A family that mends nets with the money that is due to the boat arrives
 * at the settlement unable to pay, takes a strike, and compounds it, so the
 * reserve this returns is a note that has come due, not a season of living
 * costs.
 *
 * Overdue notes count at full: a note that took a strike is still owed, and
 * §5.12.5 keeps the interest running on it.
 */
export function boatDebtDue(state: GameState, season: Season, year: number): number {
  let total = 0
  for (const note of state.notes) {
    if (note.creditor === 'family') continue
    if (noteIsDue(note, season, year) || note.strikes > 0) total += note.amount
  }
  return total
}

const SEASON_ORDER: Season[] = ['spring', 'summer', 'autumn', 'winter']

/**
 * A note is overdue once the season it fell due has been settled without it
 * being paid, which is exactly when a strike was recorded. A note that took a
 * strike stays overdue until it is cleared, so the rate keeps running on it.
 */
function isOverdue(note: Cambiale, season: Season, year: number): boolean {
  return note.strikes > 0 && noteIsDue(note, season, year)
}

/** How many season boundaries sit between two points on the calendar. */
export function seasonsBetween(from: Season, fromYear: number, to: Season, toYear: number): number {
  const seasonsPerYear = SEASON_ORDER.length
  const fromIndex = fromYear * seasonsPerYear + SEASON_ORDER.indexOf(from)
  const toIndex = toYear * seasonsPerYear + SEASON_ORDER.indexOf(to)
  return toIndex - fromIndex
}

/** The next season boundary, as the loop needs to step one settlement at a time. */
export function advanceSeason(season: Season, year: number): { season: Season; year: number } {
  const next = SEASON_ORDER.indexOf(season) + 1
  if (next < SEASON_ORDER.length) return { season: SEASON_ORDER[next]!, year }
  return { season: 'spring', year: year + 1 }
}

// ---------------------------------------------------------------------------
// Season settlement (§5.12.3)
// ---------------------------------------------------------------------------

/**
 * Run the nine settlement steps, in the order the guide gives them.
 *
 * The order is the design. Living costs come first, so a family that cannot
 * feed itself falls into an overdue note before the cambiali are even looked at;
 * interest is charged after the payments, so interest on money never handed
 * over this season is not charged; bank health moves after idle wear, so a
 * winter in the yard is a season the grounds get back.
 */
export function settleSeason(
  state: GameState,
  previous: { season: Season; year: number },
  seizureLoss: SeizureLoss = 'heirloom',
): SettlementReport {
  const emitted: EmittedEvent[] = []
  const steps: SettlementLine[] = []
  const before = state.cash

  // 1. Living costs.
  const living = livingCost(state.era)
  const livingPaid = Math.min(state.cash, living)
  state.cash -= livingPaid
  const livingShort = living - livingPaid
  steps.push({ step: 'living', amount: -living, detail: `paid ${livingPaid} of ${living}` })
  if (livingShort > 0) {
    // §5.12.3: an unpaid amount becomes an overdue note with a strike.
    addOverdue(state, 'family', livingShort, emitted)
  }

  // 2. Cambiali due this season.
  let notesPaid = 0
  let overdueNotes = 0
  const due = state.notes.filter((n) => noteIsDue(n, previous.season, previous.year))
  for (const note of due) {
    // An amortised note is charged one season's instalment, not the balance.
    // Everything else is charged what it owes, which for a note with an
    // explicit maturity is the whole of it.
    const charge = instalmentDue(note)
    const payable = Math.min(state.cash, charge)
    state.cash -= payable
    notesPaid += payable
    note.amount -= payable
    // A strike is a missed *payment*, and what was missed is this season's
    // obligation, not the note's whole face value. A schedule note is due in
    // full and paying 10 of 24 is a miss of 14; an amortised note is due 22.5
    // and paying 20 of it is a miss of 2.5 that will be made up next season and
    // is not a default. Treating a near-paid instalment as a default is what
    // turned a 180-coin engine loan into 3 strikes and a bank seizure in the
    // first year of Era II: a family paying four fifths of a quarterly
    // instalment was recorded as not paying at all, and §5.12.5's 10% then
    // compounded on the whole 180 rather than on the 2.5.
    const missed = charge - payable
    if (missed > 0.01 && (payable <= 0.01 || !note.instalments)) {
      note.strikes += 1
      overdueNotes += 1
      if (note.creditor === 'squero') {
        // §5.14's squero column, held for step 7 the way the sea loop holds its
        // tallies: applySqueroStanding reads and spends both. This is the
        // strike, §5.12.4's own consequence.
        state.flags.squeroStrikes = Number(state.flags.squeroStrikes ?? 0) + 1
      }
      if (note.creditor === 'pescheria') {
        // The counter keeps the same book: a missed anticipo is §5.12.4's
        // strike, priced like the yard's because it is the same disappointment.
        state.flags.pescheriaStrikes = Number(state.flags.pescheriaStrikes ?? 0) + 1
      }
      if (note.creditor === 'village') {
        // The piazza's book is the same book. The village lends nothing in
        // Era I, but an overdue note is written against a creditor name, not
        // against the era's lender list, and a disappointment is the same
        // disappointment in any handwriting.
        state.flags.villageStrikes = Number(state.flags.villageStrikes ?? 0) + 1
      }
      emitted.push({ type: 'EVENT_FIRED', eventId: `note.missed.${note.creditor}` })
    } else if (missed > 0.01) {
      // Short, not default. It is still a strike on the record — the family did
      // not meet the term — but it does not become overdue money, because
      // §5.12.5 charges interest on what is late and this is not yet late, it
      // is next season's problem arriving a week early. The yard's book reads
      // the same line: no credit for a term half met.
      overdueNotes += 1
    } else if (note.creditor === 'squero' && charge > 0.01) {
      // Settled in full. §5.8 lends "as a cambiale due next season", and
      // meeting that term is the whole of what §5.14's "credit limit up" is
      // made of.
      state.flags.squeroPaidNotes = Number(state.flags.squeroPaidNotes ?? 0) + 1
    } else if (note.creditor === 'pescheria' && charge > 0.01) {
      // §5.14's pescheria column, same lender's book as the yard's: the
      // counter's opinion of a boat is how its anticipo was met. Settling one
      // in full earns the season's tally; a miss takes the strike above.
      state.flags.pescheriaPaidNotes = Number(state.flags.pescheriaPaidNotes ?? 0) + 1
    }
    if (note.instalments && note.amount > 0.01 && missed <= 0.01) {
      // Paid in full. The season counts only when the money actually moved.
      note.instalments.paid += 1
    }
  }
  state.notes = state.notes.filter((n) => n.amount > 0.01)
  steps.push({ step: 'cambiali', amount: -notesPaid, detail: `${due.length} due` })

  // 3. Hotel payments. Era I has none; the step is here so the order is visible
  //    rather than implied by its absence.
  steps.push({ step: 'hotel', amount: 0, detail: 'no contracts in Era I' })

  // 4. Interest on what is still owed. §5.12.4 calls this the *overdue* rate,
  //    and it is overdue money that costs extra: a cambiale that has not come
  //    due yet is a promise, not a debt, and charging it compounds a schedule
  //    into a cliff — ten 24-coin notes would grow every season until paying
  //    the one that was due was impossible.
  let interest = 0
  for (const note of state.notes) {
    if (!isOverdue(note, previous.season, previous.year)) continue
    const charge = note.amount * (ECONOMY.overdueInterestPerSeason || note.interestPerSeason)
    note.amount += charge
    interest += charge
  }
  steps.push({
    step: 'interest',
    amount: interest,
    detail: `${(ECONOMY.overdueInterestPerSeason * 100).toFixed(0)}% on overdue`,
  })

  // 5. Idle wear. A boat that hauled out for the winter keeps its hull.
  const hauledOut = state.flags.winterHaulOut === true
  for (const [component, amount] of Object.entries(wearPerSeasonIdle())) {
    if (component === 'hull' && hauledOut && BOAT.winterHaulOutCountersIdleHull) continue
    if (amount === 0) continue
    state.boat.condition[component as ComponentId] = clamp(
      (state.boat.condition[component as ComponentId] ?? 100) + amount,
      0,
      100,
    )
  }
  steps.push({
    step: 'wear',
    amount: 0,
    detail: hauledOut ? 'hull spared: winter haul-out' : 'idle wear',
  })

  // 6. Bank health (§5.5.2).
  const bankAfter = updateBanks(state, previous.season)
  steps.push({ step: 'banks', amount: 0, detail: summarise(bankAfter) })

  // 7. Reputation drifts 2 points toward 50.
  for (const faction of Object.keys(state.reputation) as Array<keyof typeof state.reputation>) {
    const value = state.reputation[faction]
    state.reputation[faction] = value < 50 ? Math.min(50, value + 2) : Math.max(50, value - 2)
  }
  // …and the fleet's opinion of this boat is judged before the forgetting, not
  // after. A season is what the fleet did with you in it; the drift is the world
  // going back to normal once it is over. Running them the other way round
  // would make the drift a reward for having earned nothing.
  const standing = applyFleetStanding(state)
  const yard = applySqueroStanding(state)
  const counter = applyPescheriaStanding(state)
  const piazza = applyVillageStanding(state)
  const harbour = applyCapitaneriaStanding(state)
  const hotels = applyHoteliersStanding(state)
  const parts = [
    standing.delta === 0
      ? null
      : `fleet ${standing.delta > 0 ? '+' : ''}${standing.delta} (${standing.reason})`,
    yard.delta === 0 ? null : `squero ${yard.delta > 0 ? '+' : ''}${yard.delta} (${yard.reason})`,
    counter.delta === 0
      ? null
      : `pescheria ${counter.delta > 0 ? '+' : ''}${counter.delta} (${counter.reason})`,
    piazza.delta === 0
      ? null
      : `village ${piazza.delta > 0 ? '+' : ''}${piazza.delta} (${piazza.reason})`,
    harbour.delta === 0
      ? null
      : `capitaneria ${harbour.delta > 0 ? '+' : ''}${harbour.delta} (${harbour.reason})`,
    hotels.delta === 0
      ? null
      : `hoteliers ${hotels.delta > 0 ? '+' : ''}${hotels.delta} (${hotels.reason})`,
  ].filter(Boolean)
  steps.push({
    step: 'reputation',
    amount: 0,
    detail:
      parts.length === 0
        ? 'each faction 2 toward 50'
        : `each faction 2 toward 50; ${parts.join('; ')}`,
  })

  // 8. Family morale. No event engine yet, so this is the check and nothing else.
  steps.push({ step: 'morale', amount: 0, detail: `morale ${state.family.morale}` })

  // §5.9.3's "Season decay". It sits here rather than at step 7 because it is
  // the same forgetting the reputation drift is: the season ends, and both the
  // fleet's opinion of you and the town's memory of your sails are two points
  // closer to nothing. Written next to the drift it is also legible next to it
  // — a boat that sails four `mezzo` days and loses two of them to the season
  // decay is exactly the boat §5.9.3's table is describing.
  const forgotten = RECOGNITION.seasonDecay
  state.recognition = Math.max(0, state.recognition - forgotten)

  // 9. Seizure, which is the consequence of step 2's strikes.
  const seized = applySeizures(state, emitted, chooseSeizureLoss(state, seizureLoss))
  if (seized) steps.push({ step: 'seizure', amount: 0, detail: 'a creditor took something' })

  return {
    steps,
    livingPaid,
    notesPaid,
    interestCharged: interest,
    paidAllNotes: state.notes.length === 0,
    // Notes still on the book, not notes in arrears: a schedule of ten has
    // nine left after the first settlement and nothing is wrong with that.
    // Only a note that took a strike this season is overdue.
    outstandingNotes: state.notes.length,
    overdueNotes,
    seized,
    bankAfter,
    net: state.cash - before,
    fleet: standing,
    fleetRepAfter: state.reputation.fleet,
    pescheriaRepAfter: state.reputation.pescheria,
    villageRepAfter: state.reputation.village,
    capitaneriaRepAfter: state.reputation.capitaneria,
    hoteliersRepAfter: state.reputation.hoteliers,
    squero: yard,
    pescheria: counter,
    village: piazza,
    capitaneria: harbour,
    hoteliers: hotels,
  }
}

function addOverdue(
  state: GameState,
  creditor: string,
  amount: number,
  emitted: EmittedEvent[],
): void {
  const existing = state.notes.find((n) => n.creditor === creditor && n.amount > 0)
  if (existing) {
    existing.amount += amount
    existing.strikes += 1
  } else {
    state.notes.push({
      id: nextNoteId(state),
      creditor,
      amount,
      issuedSeason: state.date.season,
      issuedYear: state.date.year,
      dueInSeasons: 0,
      interestPerSeason: ECONOMY.overdueInterestPerSeason,
      strikes: 1,
    })
  }
  emitted.push({ type: 'EVENT_FIRED', eventId: `overdue.${creditor}` })
}

/**
 * §5.12.4's choice, taken on the family's behalf when nobody chose.
 *
 * The guide offers three prices and this function used to charge the gear
 * unconditionally. Gear 0 is "cannot haul" (§5.7.3) and a new net is 15 coins
 * (§5.8), so a family that was seized while broke could not fish and could not
 * buy its way back to fishing: `shouldSail` refuses a dead net and the yard
 * will not mend what it cannot be repaid for. That is not a difficulty curve,
 * it is a stopped clock — over the 41-year chain it held a greedy campaign in
 * a permanent lockout for the last 23 years, sailing 3 days in 24 and measuring
 * a frozen state as though it were a played one.
 *
 * So the loss is a parameter and the callers pick. The fallback is the heirloom
 * rather than the gear, and that ordering is the whole point: every other price
 * in §5.12.4 is a thing the family can earn back, and the one that cannot is
 * the one you do not pick for someone who is already out of options.
 */
export function chooseSeizureLoss(state: GameState, prefer: SeizureLoss = 'heirloom'): SeizureLoss {
  // A family that cannot replace the net cannot be charged with the net.
  //
  // This is the floor under the whole choice, and it is a rule rather than a
  // bot setting because it is true of a player too: §5.12.4 offers three prices
  // and a household with 0 coins and no credit left has no way to pay this one
  // again, so taking it is not a difficulty, it is the end of the campaign. With
  // greedy on the gear preference and no floor, a broke run was seized 44 times
  // in 41 years — 24 of them inside Era III alone — because every seizure took
  // the gear, the gear meant no fishing, and no fishing meant the 15 coins that
  // would have bought it back.
  if (prefer === 'gear' && !canReplaceGear(state)) {
    return state.heirloom === undefined ? 'festival' : 'heirloom'
  }
  if (prefer === 'heirloom' && state.heirloom === undefined) return 'festival'
  return prefer
}

/**
 * Whether this family could buy a new net (§5.8) if it had to — in coins, or
 * on the yard's own credit.
 *
 * Deliberately not "can it afford it right now": the net is bought at the yard
 * before the sortie, and a family that has 15 coins and owes 40 is worse off
 * than a family that has none and owes none. What matters is whether the
 * purchase is reachable at all, and the yard's §5.8 line is the only other
 * route to it.
 */
function canReplaceGear(state: GameState): boolean {
  const cost = netCost(state.era)
  if (state.cash >= cost) return true
  return squeroCreditAvailable(state) >= cost
}

/**
 * §5.12.4: three strikes with one creditor and the player loses something.
 *
 * **The seizure settles the book.** This is the reading that makes §5.12.4 a
 * terminal penalty rather than a subscription, and it is not a small change:
 * the strikes already reset here, so without the write-off a family that reached
 * three strikes simply started the same three again, and the debt it had not
 * paid grew at §5.12.3's 10% a season for as long as the campaign lasted.
 *
 * Measured over the 41-year chain, 100 runs a bot, with the write-off and
 * without it:
 *
 * |                               | before | after   |
 * | ----------------------------- | ------ | ------- |
 * | cautious seizures, whole chain | 120    | **7**   |
 * | cautious income in Era III     | 1063   | **2358** |
 * | cautious cash at 1989          | 224    | **874** |
 * | greedy income in Era III       | 14     | **1262** |
 * | `cautiousPaysAllNotes`, Era I alone | 64.7% | **84.7%** |
 *
 * The last row is what settles the question of whether this is a reading or an
 * invention. §14.3's own band is 70–85% and the yard rewrite had to band the
 * row at 58–72% to hold it, because the loop that kept a careful household from
 * ever clearing its book was this and nothing else. With the write-off the row
 * is back inside the guide's own numbers.
 *
 * The guide's text is "3 strikes with the same creditor → the player chooses one
 * to lose: the heirloom, the gear (to 0), or a family festival next year" and
 * "the boat itself is never seized". It does not say the debt survives, and a
 * penalty that leaves the debt in place is not a penalty: the family loses the
 * heirloom and still owes for it. What the guide now says is the sentence this
 * adds, and what BALANCE_LOG.md records is that the sentence was added because
 * the arithmetic demanded it and not because the guide had it.
 *
 * The exception is §5.16's engine loan, which is a mortgage and not a counter
 * debt: see the write-off below and BALANCE_LOG.md, where writing it off too
 * made Era II's row read 100% of 1839 runs.
 */
function applySeizures(
  state: GameState,
  emitted: EmittedEvent[],
  loss: SeizureLoss = 'heirloom',
): boolean {
  let seized = false
  const byCreditor = new Map<string, number>()
  for (const note of state.notes) {
    byCreditor.set(note.creditor, Math.max(byCreditor.get(note.creditor) ?? 0, note.strikes))
  }
  for (const [creditor, strikes] of byCreditor) {
    if (strikes < ECONOMY.strikesBeforeSeizure) continue
    seized = true
    // The boat is never seized. Which of the three prices is taken is the
    // guide's "the player chooses", resolved above.
    applySeizureLoss(state, loss)
    if (loss === 'festival') state.flags.festivalNextYear = false
    state.family.morale += ECONOMY.seizureMoraleCost
    state.reputation[creditor as keyof typeof state.reputation] = Math.max(
      0,
      (state.reputation[creditor as keyof typeof state.reputation] ?? 50) +
        ECONOMY.seizureCreditorRep,
    )
    for (const note of state.notes) {
      if (note.creditor !== creditor) continue
      // The write-off, and it does not touch §5.16's engine loan. A seizure is
      // a *counter* remedy: the fisherman's guild, the yard and Tonino are three
      // people the family owes across a counter, and a loss of the heirloom
      // settles a score with them. The engine is a mortgage — 180 coins over 8
      // seasons at 5%, with its own instalment every season — and writing it off
      // on three missed payments made §14.3's Era II row read 100% of 1839 runs,
      // which is a row that stopped measuring anything. A bank does not take the
      // heirloom and call the mortgage settled.
      //
      // `amount = 0` rather than splicing the note out, because the settlement
      // already filters zero-amount notes off the book at the end of step 2, and a
      // spliced list would leave a gap in the ids a later note reads.
      note.strikes = 0
      if (creditor !== ENGINE.loanCreditor) note.amount = 0
    }
    emitted.push({ type: 'EVENT_FIRED', eventId: `seizure.${creditor}` })
  }
  return seized
}

/**
 * The three prices of §5.12.4, applied one at a time.
 *
 * The festival is the guide's "a family festival next year": the loss is the
 * festival, not the morale, so the flag is what the calendar reads and the
 * morale is §5.12.4's own -15 charged by the caller on the same line it always
 * was. Written as a function rather than three branches at the call site
 * because the heirloom is optional — `handover.ts` can leave the slot empty —
 * and a seizure that "loses" a thing the family does not have is a seizure
 * that took nothing at all.
 */
function applySeizureLoss(state: GameState, loss: SeizureLoss): void {
  switch (loss) {
    case 'gear':
      // The boat is never seized. The gear goes, because it is the cheapest
      // thing that is both the boat's and not the family's history.
      state.boat.condition.gear = 0
      break
    case 'heirloom':
      state.heirloom = undefined
      break
    case 'festival':
      state.flags.festivalNextYear = false
      break
  }
}

// ---------------------------------------------------------------------------
// Bank health (§5.5.2)
// ---------------------------------------------------------------------------

/**
 * health += natural − fleetPressure + playerNet, clamped 0-100.
 *
 * `playerNet` is the sum of the season's release and keep effects, accumulated
 * by the sea loop into `flags.playerBankNet`. Collapse is sticky: a ground
 * below 30 recovers at half rate, which is what makes a ruined bank take
 * seasons rather than one good winter to come back.
 */
export function updateBanks(state: GameState, season: Season): Record<string, number> {
  const pressure = fleetPressure(state.era)
  // §5.5.3: the practice is adopted only with standing AND with the behaviour.
  // Mockery (rep <= 30) needs no separate branch: it is already excluded,
  // because 30 is below the 70 the bonus requires. Writing it as a second case
  // would imply the two could interact, and they cannot.
  const practice =
    state.reputation.fleet >= BANK.practiceFleetRep &&
    releaseShareThisSeason(state) >= BANK.practiceReleaseShare
  const effectivePressure = practice ? pressure + BANK.practicePressureBonus : pressure

  // §5.5.3's gate is answered here and the season's small-fish tallies are
  // spent at the end of this function, so step 7 cannot ask the same question
  // again. The answer is what the fleet's standing is built on: a season that
  // released the share is a season the fleet saw the practice happen.
  //
  // The *behaviour* is what is recorded, not the gate. The gate also asks
  // whether the fleet already respects this boat, and a reputation that can
  // only be earned by already being respected is a number that can only go
  // down — §5.5.3's 70 would be unreachable by construction, and so would
  // §6.2's promise of lifting a cap that needs the number to rise.
  state.flags.fleetSharedThisSeason = releaseShareThisSeason(state) >= BANK.practiceReleaseShare
  // The gate, which is a different question from the behaviour above and the
  // one §5.5.3's `fleetPressure -1` actually hangs on. Without it the campaign
  // cannot say whether the practice was ever *in force* as opposed to performed,
  // and §14.3's Era III row - "offshore bank health with the §5.5.3 practice
  // active ≥ 4 seasons" - is a target about the gate that could not be measured
  // at all. The two flags are separate on purpose: the behaviour is the fleet's
  // standing, the gate is the standing plus the behaviour.
  state.flags.fleetPracticeActiveSeason = practice

  const net = (state.flags.playerBankNet ?? {}) as Record<string, number>
  const out: Record<string, number> = {}

  for (const group of ['coastal', 'pelagic', 'offshore'] as const) {
    const before = state.banks[group]
    // Collapse is sticky: below 30 the ground recovers at half rate.
    const natural =
      (season === 'winter' ? BANK.naturalWinter : BANK.naturalPerSeason) *
      (before < BANK.collapseThreshold ? BANK.collapseMultiplier : 1)
    const after = clamp(before + natural - effectivePressure + (net[group] ?? 0), 0, 100)
    state.banks[group] = after
    out[group] = after
  }
  // Every tally here is per season, so they are spent with it.
  delete state.flags.playerBankNet
  delete state.flags.smallReleased
  delete state.flags.smallKept
  return out
}

/**
 * §5.5.3's gate: the share of the season's small fish that went back.
 *
 * A season with no small fish at all scores 0, not 1. The fleet adopts the
 * practice because it watched boats do it, and a boat that never had the
 * choice has shown nothing — handing out the bonus for an empty deck would
 * make the reward for the behaviour cheaper than ignoring it.
 */
function releaseShareThisSeason(state: GameState): number {
  const released = Number(state.flags.smallReleased ?? 0)
  const kept = Number(state.flags.smallKept ?? 0)
  const total = released + kept
  return total > 0 ? released / total : 0
}

export interface FleetStanding {
  /** What the season did to the fleet's opinion, before the drift's forgetting. */
  delta: number
  /** The gains, the losses, and the multiplier, printed into the season log. */
  reason: string
}

/**
 * §5.14: what one season did to the fleet's opinion of this boat.
 *
 * The guide gives the thresholds and the effects and never says what produces
 * a gain, so the two connections it does draw are the whole of it. An escort
 * of §5.2.4.3 is the fleet choosing to put a second hull beside this one in a
 * storm, and §5.5.3's release share is the behaviour §5.5.3 says the fleet
 * adopts when enough of it watches. The losses are the same sentence backwards:
 * a boat the fleet had to look after in the dark is a boat it stops vouching
 * for, and §5.14's distrusted column — no escorts — is what that looks like
 * when it compounds.
 *
 * Gains are multiplied by §5.9.3's `0.5 + recognition / 200` and losses are
 * not. That asymmetry is the guide's word ("gains") and it is the difference
 * between reputation and fame: being widely known should make the fleet warmer
 * towards you, and it should not make them look away a little less when you
 * come in at two in the morning with the boat full.
 *
 * The per-season caps are what keep a single storm from being worth a decade.
 * Without them a rough autumn is a permanent promotion, and the number stops
 * describing an opinion and starts describing the weather.
 */
export function applyFleetStanding(state: GameState): FleetStanding {
  const escorts = Number(state.flags.fleetEscorts ?? 0)
  const nights = Number(state.flags.fleetNightsAtSea ?? 0)
  const strandings = Number(state.flags.fleetStrandings ?? 0)
  const sinkings = Number(state.flags.fleetSinkings ?? 0)
  const shared = state.flags.fleetSharedThisSeason === true

  const escortGain = Math.min(escorts * REPUTATION.escortGain, REPUTATION.escortGainMax)
  const rawGain = escortGain + (shared ? REPUTATION.practiceGain : 0)
  const multiplier = fleetGainMultiplier(state)
  const gain = Math.round(rawGain * multiplier)
  const uncapped =
    Math.min(nights * REPUTATION.nightAtSeaLoss, REPUTATION.nightAtSeaLossMax) +
    strandings * REPUTATION.strandingLoss +
    sinkings * REPUTATION.sinkingLoss
  // The season's total loss is capped as well as each of its terms. A boat
  // that strands four days in a row has already paid for it four times over in
  // the simulation — the lost day, the catch that spoiled, the gear — and §5.14
  // is an opinion, not a second invoice.
  const loss = Math.min(uncapped, REPUTATION.lossMax)

  const delta = gain - loss
  const before = state.reputation.fleet
  state.reputation.fleet = clamp(before + delta, REPUTATION.bounds.min, REPUTATION.bounds.max)

  // The season's tally is spent with it, in the same spirit as the small-fish
  // counters: a number that survives a settlement is a number that is
  // counted twice.
  delete state.flags.fleetEscorts
  delete state.flags.fleetNightsAtSea
  delete state.flags.fleetStrandings
  delete state.flags.fleetSinkings
  delete state.flags.fleetSharedThisSeason

  const parts: string[] = []
  if (escortGain > 0) parts.push(`${escorts} escort${escorts === 1 ? '' : 's'}`)
  if (shared) parts.push('§5.5.3 release share')
  if (gain > 0) parts.push(`x${multiplier.toFixed(2)} recognition`)
  if (loss > 0) {
    const lost: string[] = []
    if (nights > 0) lost.push(`${nights} night${nights === 1 ? '' : 's'} at sea`)
    if (strandings > 0) lost.push(`${strandings} stranding${strandings === 1 ? '' : 's'}`)
    if (sinkings > 0) lost.push(`${sinkings} sinking${sinkings === 1 ? '' : 's'}`)
    parts.push(`−${loss} for ${lost.join(', ')}`)
  }
  return {
    delta,
    reason: parts.length > 0 ? parts.join(', ') : 'nothing the fleet had an opinion about',
  }
}

export interface YardStanding {
  delta: number
  reason: string
}

/**
 * §5.14's squero column, judged in the same step 7 as the fleet's — and read
 * the way §5.8 reads the yard: as a lender.
 *
 * §5.8's credit is "as a cambiale due next season", so the yard's opinion of a
 * boat is formed by how those cambiali were met, not by how much work was
 * bought. Cash on the counter earns nothing: a family that never borrows was
 * never trusted with anything, and a family that borrows and settles every
 * season is exactly the one "credit limit up" is written for. The gains are
 * therefore tallied at step 2, where a settled squero note is a fact the
 * settlement already handles; the losses here are §5.12.4's own consequences —
 * a strike is the disappointment the distrusted cell prices, a seizure is the
 * guide's explicit −10, charged in `applySeizures` because that is where
 * seizures exist. Everything else about the yard is §5.8's price table, and a
 * price table does not care who you are.
 */
export function applySqueroStanding(state: GameState): YardStanding {
  const paidNotes = Number(state.flags.squeroPaidNotes ?? 0)
  const strikes = Number(state.flags.squeroStrikes ?? 0)

  const gain = Math.min(paidNotes * REPUTATION.squeroPayGain, REPUTATION.squeroPayGainMax)
  const loss = strikes * REPUTATION.squeroStrikeLoss
  const delta = gain - loss
  const before = state.reputation.squero
  state.reputation.squero = clamp(before + delta, REPUTATION.bounds.min, REPUTATION.bounds.max)

  delete state.flags.squeroPaidNotes
  delete state.flags.squeroStrikes

  const parts: string[] = []
  if (paidNotes > 0) parts.push(`${paidNotes} note${paidNotes === 1 ? '' : 's'} settled`)
  if (strikes > 0) parts.push(`${strikes} strike${strikes === 1 ? '' : 's'}`)
  return {
    delta,
    reason: parts.length > 0 ? parts.join(', ') : "nothing on the yard's book this season",
  }
}

export interface CounterStanding {
  delta: number
  reason: string
}

/**
 * §5.14's pescheria column, judged at the same step 7.
 *
 * The counter is two things to a family — §5.6's daily buyer and §5.12.4's
 * other lender — and both leave a mark the guide connects:
 *
 * - §5.3.6 opens the market only "if arriving before the end of B7", and
 *   §5.6.4 prices a crate held overnight at 0.7. The counter therefore sees
 *   every sale at the top of its freshness table, and buying at day 0 is the
 *   behaviour "fresh fish at honest prices" actually is. The gain is +1 per
 *   fresh pescheria sale, capped at +3 — the small coin of a working
 *   relationship, not a second score.
 * - A market day that ended in a spoiled discard (§5.6.4) is waste the
 *   counter watched happen. The loss is charged once for the season, not per
 *   crate: §5.14 is an opinion, and a bad week is one bad week whether one
 *   crate rotted or ten.
 * - The anticipo is §5.12.4's table with the yard's: settled in full is +1
 *   (capped with the fresh sales at +3), a miss is the strike at −5, a seizure
 *   of a pescheria note is the guide's −10 via `applySeizures`.
 *
 * What deliberately earns nothing: selling more, selling dearer, or selling to
 * the quay. A buyer does not owe the counter its surplus, and a rule that paid
 * for volume would rank the bots by how much they catch — which is the
 * customership mistake the squero's column already made once.
 */
export function applyPescheriaStanding(state: GameState): CounterStanding {
  const freshSales = Number(state.flags.pescheriaFreshSales ?? 0)
  const spoilage = Number(state.flags.pescheriaSpoilage ?? 0)
  const paidNotes = Number(state.flags.pescheriaPaidNotes ?? 0)
  const strikes = Number(state.flags.pescheriaStrikes ?? 0)

  const gain = Math.min(
    freshSales * REPUTATION.pescheriaFreshGain + paidNotes * REPUTATION.pescheriaPayGain,
    REPUTATION.pescheriaGainMax,
  )
  const loss =
    (spoilage > 0 ? REPUTATION.pescheriaSpoilLoss : 0) + strikes * REPUTATION.pescheriaStrikeLoss
  const delta = gain - loss
  const before = state.reputation.pescheria
  state.reputation.pescheria = clamp(before + delta, REPUTATION.bounds.min, REPUTATION.bounds.max)

  delete state.flags.pescheriaFreshSales
  delete state.flags.pescheriaSpoilage
  delete state.flags.pescheriaPaidNotes
  delete state.flags.pescheriaStrikes

  const parts: string[] = []
  if (freshSales > 0) parts.push(`${freshSales} fresh sale${freshSales === 1 ? '' : 's'}`)
  if (paidNotes > 0) parts.push(`${paidNotes} note${paidNotes === 1 ? '' : 's'} settled`)
  if (spoilage > 0) parts.push(`${spoilage} spoiled discard${spoilage === 1 ? '' : 's'}`)
  if (strikes > 0) parts.push(`${strikes} strike${strikes === 1 ? '' : 's'}`)
  return {
    delta,
    reason: parts.length > 0 ? parts.join(', ') : "nothing on the counter's book this season",
  }
}

/**
 * §5.14's village column, judged at the same step 7 — and read as the piazza,
 * which is what the guide names the faction: "village (church and piazza)".
 *
 * The piazza is not the market. Selling fish is the pescheria's column and the
 * quay's price; the village's opinion is of the family, and the guide connects
 * it to exactly one behaviour a simulation can see: §5.7.3's own cell, "paint
 * < 20: village rep −1 per season". A boat with the colour gone is a boat the
 * piazza looks past — visible neglect, charged once for the season and not per
 * point of missing paint, because an opinion about neglect is not a wear bill.
 *
 * What earns nothing today: the guide's village +N lines all live on the event
 * table (§5.15.5: the fair, the blessing, the cousins) and on the land-day UI
 * (M4), and neither exists yet. A synthetic festival would be the
 * customership mistake a third time — paying for a behaviour no player made.
 * The strike is kept anyway, for the same reason the fleet's tallies are kept
 * before any bot can earn them: §5.12.3's overdue note is written against a
 * creditor name, and a miss is a miss in any handwriting.
 */
export function applyVillageStanding(state: GameState): VillageStanding {
  const strikes = Number(state.flags.villageStrikes ?? 0)
  const paint = state.boat.condition.paint ?? 100
  // §5.7.3's threshold, read off the boat as the settlement finds it. A repair
  // during the season is already in the number; a boat the family let sit at
  // 18 through the year and fixed on the last day looks the same as one fixed
  // in spring, which is the reading the text allows.
  const shabby = paint < 20

  const loss = (shabby ? REPUTATION.villagePaintLoss : 0) + strikes * REPUTATION.villageStrikeLoss
  const delta = loss > 0 ? -loss : 0
  const before = state.reputation.village
  state.reputation.village = clamp(before + delta, REPUTATION.bounds.min, REPUTATION.bounds.max)

  delete state.flags.villageStrikes

  const parts: string[] = []
  if (shabby) parts.push('paint below 20 (§5.7.3)')
  if (strikes > 0) parts.push(`${strikes} strike${strikes === 1 ? '' : 's'}`)
  return {
    delta,
    reason: parts.length > 0 ? parts.join(', ') : 'nothing the piazza had an opinion about',
  }
}

export interface VillageStanding {
  delta: number
  reason: string
}

/** The shape the last two §5.14 columns report under. */
export interface PortStanding {
  delta: number
  reason: string
  /** The season's tally, for the harness; 0 when the book was empty. */
  count: number
}

/**
 * §5.14's capitaneria column, judged at the same step 7 — the faction whose
 * guide-given life is almost entirely elsewhere.
 *
 * Notices (Era IV closures), permits, the papers of `e1_capitaneria_papers`,
 * the war relic of §5.15.5: every writer the guide names lives on the event
 * table or the land-day UI, and neither exists yet. So nothing earns standing
 * here by design — a synthetic report would be the customership mistake a
 * fourth time — and the lender's-book principle does not apply, because the
 * guide gives this column no book to read.
 *
 * What it does give is the distrusted cell, and it is already live: §5.14's
 * "inspections (lose a day)" is thrown in the day loop
 * (`capitaneriaInspection`), against a boat that would otherwise sail, and
 * reaches the settlement only as the tally it leaves. The respected cell —
 * "notices one season early" — needs the notice board (M4/Era IV) and is
 * declared as a constant (`capitaneriaNoticeLead`) rather than faked.
 */
export function applyCapitaneriaStanding(state: GameState): PortStanding {
  const inspections = Number(state.flags.capitaneriaInspections ?? 0)
  const lost = inspections * REPUTATION.capitaneriaInspectionDayLoss
  const delta = lost > 0 ? -lost : 0
  const before = state.reputation.capitaneria
  state.reputation.capitaneria = clamp(before + delta, REPUTATION.bounds.min, REPUTATION.bounds.max)

  delete state.flags.capitaneriaInspections

  return {
    delta,
    reason:
      inspections > 0
        ? `${inspections} inspection${inspections === 1 ? '' : 's'} (§5.14)`
        : "nothing on the harbour's book this season",
    count: inspections,
  }
}

/**
 * §5.14's hoteliers column, read from §5.18, which is where the guide talks
 * about them: "Missing a weekly delivery: hoteliers rep −5 and a penalty of
 * 1 crate's value" is the faction's one explicit writer, transcribed whole.
 *
 * Contracts do not exist yet (§5.18 is Era II–IV, the contract picker
 * unbuilt), so the book is wired and idle — the same latent shape as the
 * pescheria's anticipo and the village's strikes: exercised by tests, not by
 * campaigns, and priced only by the guide's own line. A default is not a
 * miss (`e2_hotel_default` prices accepting at +3 and confronting at −5), and
 * the respected cell — "better contracts, lower default risk" — belongs to
 * the contract picker, not to the settlement. Deliveries made on time earn
 * nothing: the guide gives on-time delivery no writer, and a rule that paid
 * for showing up would be the customership mistake a fourth time.
 */
export function applyHoteliersStanding(state: GameState): PortStanding {
  const missed = Number(state.flags.hoteliersMissedDeliveries ?? 0)
  const lost = missed * REPUTATION.hoteliersMissedDeliveryLoss
  const delta = lost > 0 ? -lost : 0
  const before = state.reputation.hoteliers
  state.reputation.hoteliers = clamp(before + delta, REPUTATION.bounds.min, REPUTATION.bounds.max)

  delete state.flags.hoteliersMissedDeliveries

  return {
    delta,
    reason:
      missed > 0
        ? `${missed} missed deliver${missed === 1 ? 'y' : 'ies'} (§5.18)`
        : 'no contracts on the book this season',
    count: missed,
  }
}

/**
 * §5.9.3: "fleet reputation gains x (0.5 + recognition / 200)", and §5.9.4's
 * `assunta_penelo` adds a fifth to the gain for carrying the *Assunta*'s vane.
 */
export function fleetGainMultiplier(state: GameState): number {
  const m = REPUTATION.gainMultiplier
  const raw = m.base + state.recognition / m.recognitionDivisor
  const penelo = (state.knowledge?.owner ?? []).includes('assunta_penelo') ? m.assuntaPenelo : 0
  return Math.max(m.min, raw + penelo)
}

function summarise(banks: Record<string, number>): string {
  return Object.entries(banks)
    .map(([g, v]) => `${g} ${v.toFixed(0)}`)
    .join(', ')
}

/** Era I's whole credit menu, for the bots to choose from. */
export function availableCredit(state: GameState): string[] {
  return ['pescheria', 'squero', 'partner', 'bank'].filter((c) => creditLimit(state, c) > 0)
}

export function eraLabel(era: EraId): string {
  return era === 'prologue' ? 'Prologue' : `Era ${era.slice(1).toUpperCase()}`
}
