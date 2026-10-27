/**
 * The campaign loop.
 *
 * A sequence of days carrying one `GameState` forward: dawn, decide, sortie or
 * land day, market, night; then, at the end of a season, the nine settlement
 * steps of §5.12.3.
 *
 * This is the layer §14.4's quality gate needs and the sea table alone could
 * not provide. Every target in §14.3 is a statement about a *campaign*: sortie
 * length accumulates over a season, "pays all notes" is a season-settlement
 * outcome, and the cash gap between two bots is a difference of final balances.
 * None of them is measurable from a single day.
 *
 * Determinism holds across the whole campaign. A campaign is a pure function of
 * (seed, bot), and the harness relies on that to compare two runs of the same
 * configuration field by field.
 */
import {
  DAYS_PER_SEASON,
  ECONOMY,
  ERA1,
  FIRST_DUE_SEASON,
  FUEL_PER_BLOCK,
  MAX_CAMPAIGN_STEPS,
  MAX_DAY_ACTIONS,
  PROVISIONS,
  RECOGNITION,
  REPUTATION,
  SQUERO,
  TONINO_REPAY_CHANCE,
  balanceSeasonDays,
  eraEndYear as eraEndYearOf,
  eraSpanYears,
  eraStartYear,
  fleetPressure,
  hiredSailorWage,
  isChapterYear,
  livingCost,
} from '../balance.js'
import {
  quoteRepair,
  REPLACE_THRESHOLD,
  repair,
  repairOnCredit,
  replaceComponent,
  replaceOnCredit,
  eraMultiplier,
  type RepairMode,
} from '../squero.js'
import { captureState, createStreams, dayIndex, dayStreams } from '../rng.js'
import type {
  Action,
  CharacterId,
  ComponentId,
  EmittedEvent,
  EraId,
  GameState,
  HiComponent,
  Season,
  StoredCrate,
  ZoneId,
} from '../types.js'
import { beginDay, seaStep, type SeaContext, type SeaStreams } from '../sea/sortie.js'
import { ZONES } from '../sea/catch.js'
import type { Rng } from '../rng.js'
import { sellAll, isSpoiled, daysSince, type SaleResult } from '../market.js'
import {
  applyChoice,
  eligibleConditionalEvents,
  eligibleEvents,
  pickChoice,
  randomLandEvents,
} from '../events/engine.js'
import {
  advanceSeason,
  boatDebtDue,
  seedBoatNotes,
  settleSeason,
  writeNote,
  type SettlementReport,
} from '../economy.js'
import {
  chooseZone,
  nextAction,
  fuelToBuy,
  shouldPair,
  shouldSail,
  visibleForecastTension,
  type BotId,
  type BotProfile,
  type BotView,
} from './bots.js'
import { applyHandover, capFleetReputation, type HandoverRecord } from './handover.js'
import { eraBeats, type EnginePurchase } from './engine-event.js'
import { collapsedBeds, settleBeds } from '../clam.js'

export const FISHING_ZONES: ZoneId[] = ['sotto_costa', 'mezzo', 'largo']

/**
 * §5.19.2's four beds, worked with the dredge §5.19.1 makes mandatory.
 *
 * A separate list rather than a fifth entry in `FISHING_ZONES`, because they
 * are not an alternative water: §6.4 says the nets are gone, and a bot that
 * could still choose a fish zone in Era IV would measure an era where the
 * trawl never stopped. `chooseZone` filters on the boat's own gear, so a family
 * that has not converted cannot reach a bed even if it asked to.
 */
export const BED_ZONES: ZoneId[] = ['bed_uso', 'bed_cagnona', 'bed_torre', 'bed_fondo']

/** §6.1 "Starting state (Spring 1948)". The numbers are in balance.json; the ids are not. */
const STARTING = {
  knowledge: ['chioggia_blood', 'dove_and_angel'],
}

/**
 * A day is at most BLOCKS_PER_DAY actions plus prep and the arrival, so this
 * only ever bites when a bot has a bug — and a bug must be a failure, not a
 * hang, because the harness runs 10,000 campaigns.
 * Read from balance.json (limits.maxDayActions) per §14.4.
 */

export interface CampaignOptions {
  seed: string
  bot: BotId
  /** Years to play in the starting era. §6: Era I opens 1948 and runs three. */
  years: number
  /**
   * §6: the era the campaign opens in, and the last one it reaches. A handover
   * happens between them, so `['e1', 'e2']` is Era I played out and handed
   * over, and `['e2']` is a cold start in Era II — the same boat position
   * §6.2's "carried over from Era I" describes, arrived at directly.
   *
   * This used to be a label the harness printed and nothing read. `playCampaign`
   * built its state with `era: 'e1'` written in, so `--era=e2` changed the seed
   * and the cell heading and no rule at all: 400 runs of each measured 916.04
   * and 913.79 coins sold, which is noise.
   */
  eras?: EraId[]
  /** Cap on days, a safety net so a bot bug is a failure and not a hang. */
  maxDays?: number
  crew?: CharacterId[]
  startingCash?: number
}

export interface DayRecord {
  date: GameState['date']
  sailed: boolean
  zone?: ZoneId
  blocks: number
  hauls: number
  crates: number
  grossCoins: number
  soldCoins: number
  storms: number
  endedAt: 'arrived' | 'sunk' | 'stranded'
  /** §5.2.4.3: fleet boats that sailed with this one. */
  escorts: number
  /** §5.1: nights the boat spent at sea. */
  nightsAtSea: number
  /** Coins spent at the squero, and what it was spent on (§5.8). */
  repairCoins: number
  /** Borrowed from the yard rather than paid (§5.8 credit). */
  repairCredit: number
  repaired?: ComponentId
  /** The visible forecast tension, which is what the bot decided on. */
  visibleTension: number | null
  /** Cash at the end of the day. A season's record only shows the total. */
  cash: number
  /** §5.15: the event the land phase fired, `id:choice`. */
  eventFired?: string
  /**
   * §4.6: this day belongs to an interlude the game auto-simulated rather than
   * to a chapter-year it played. The day was still lived — the bot sailed it,
   * the market ran, the season settled — so this says what the *player* was not
   * shown, and it is what a save compresses into §6.1's "Auto-sim of 3 years".
   */
  autoSimmed: boolean
}

/** §6.1's interlude: the years between two chapter-years, as one summary. */
export interface InterludeRecord {
  era: EraId
  /** First and last auto-simmed calendar year, inclusive. */
  from: number
  to: number
  /** What the household held when it began and when it ended. */
  cashBefore: number
  cashAfter: number
  /** Cambiali on the book at each end of it. */
  notesBefore: number
  notesAfter: number
  /** Seasons the loop settled inside it — four a year, every year. */
  seasons: number
}

export interface SeasonRecord {
  season: Season
  year: number
  days: number
  sorties: number
  /** What the hold was worth, crate count weighted — see runDay's ARRIVED. */
  grossCoins: number
  /** Coins the season took out: provisions, repairs, notes. */
  spentCoins: number
  /** Coins the season actually put in the pocket at the pescheria. */
  earnedCoins: number
  settlement: SettlementReport
  endingCash: number
  bankAfter: Record<string, number>
}

export interface CampaignResult {
  seed: string
  bot: BotId
  finalCash: number
  finalBank: Record<string, number>
  /**
   * §5.7.4's per-component historical integrity at the end of the campaign.
   * §14.3 reads it as a total, and the total needs the four, because a hull at
   * 40 and a hull at 100 can average to the same figure once the other three
   * are counted.
   */
  finalHi: Record<HiComponent, number>
  /**
   * §5.7.1's six component conditions at the end of the campaign. Gear and
   * engine are in here alongside the four that carry HI, because the harness
   * needs to see what the yard was spending its season on: a boat can end the
   * era with a perfect net and a hull that has rotted the whole way through.
   */
  finalCondition: Record<ComponentId, number>
  /** §5.16: whether the boat has an engine at the end. Not a condition. */
  finalHasEngine: boolean
  /**
   * §5.3.5's roster at the end of the run: the family, plus whoever the table
   * hired (Era I's `e1_remo_asks_work`). It is here because a hire is a wage
   * for the rest of the era and the harness has to be able to see who is being
   * paid for it.
   */
  finalCrew: CharacterId[]
  /** No note is outstanding at the end of the campaign. §14.3 measures this. */
  paidAllNotes: boolean
  /** No note was ever overdue. A family that defaults and recovers is a
   * different story from one that never falls behind, and §14.3 wants the
   * second. */
  paidAllNotesEver: boolean
  /** How many times the boat sank across the campaign. §14.3 measures this. */
  sinkings: number
  totalSorties: number
  totalGross: number
  totalDays: number
  bankSeized: number
  days: DayRecord[]
  seasons: SeasonRecord[]
  /** §5.13.4: one entry per era crossed, so the transition is a record. */
  handovers: HandoverRecord[]
  /** §5.16's engine loan at the end of the run, or null if none was taken. */
  finalEngineLoan: number | null
  /** What each era was opened with, in order. The first is the start state. */
  eras: EraOpenRecord[]
  /** §6.2's beats as they were bought. Empty for a run that stays in Era I. */
  purchases: EnginePurchase[]
  /** Days the yard or the mechanic took, and the seasons they came out of. */
  installDaysLost: number
  /** §6.2: settlements that ended with `fleet_prejudice` still capping. */
  prejudiceSeasons: number
  /**
   * Seasons in which §5.5.3's practice was in force — the gate, not the
   * behaviour: fleet reputation at 70 and the season's small-fish release share
   * at 0.7, which is what earns `fleetPressure - 1`.
   *
   * §14.3's third Era III row is "offshore bank health at era end, with the
   * §5.5.3 practice active ≥ 4 seasons | ≥ 50", and it is a claim about a whole
   * era rather than a season. Carried here because the era is the unit the
   * target is written in, and it is the only place that sees every settlement.
   *
   * Counted **per era**, not for the run. A campaign that plays e1→e2→e3 settles
   * 104 seasons and the fleet is watching in more than one of them, so a
   * whole-run total is a number about the campaign and not about Era III, where
   * the row lives: §14.3's "≥ 4 seasons" would be a filter on an era the
   * practice was adopted in a different one.
   */
  seasonsPracticeActive: Record<string, number>
  /**
   * §5.19.4's beds as they stood when the campaign stopped, and whether any of
   * them was ever below the collapse line.
   *
   * Two figures because §14.3 and §6.4 ask different questions of the same
   * ground: the Era IV rows are "at least one bed collapsed" across the era, and
   * `p4_dont_kill_the_beds` is "no bed collapsed at the end of 1989". A bed that
   * went down and recovered has answered the first and failed the second.
   */
  bedsAtEnd: Record<string, number>
  bedsEverCollapsed: boolean
  /** Hauls answered with the strict sieve, and the sacks it returned. */
  strictSievedHauls: number
  strictSieveSacks: number
  /**
   * §9.4's `e1_tonino_loan`, read at both ends.
   *
   * A pair of counters rather than one, because the event is a gamble and the
   * harness has to be able to say which half of it happened: `toninoLoans` is
   * how many times the family handed over the 20, `toninoLoansRepaid` how many
   * of those came back. The guide's 80% is a property of the pair, and this is
   * where it can be read rather than assumed.
   */
  toninoLoans: number
  toninoLoansRepaid: number
  /**
   * §4.6's interludes, in order: the stretches of years a run auto-simulated
   * between the era's chapter-years. They are here because §6.1's promises are
   * written against a whole era ("all 10 boat notes paid") and a reader has to
   * be able to see which of it happened while nobody was watching.
   */
  interludes: InterludeRecord[]
  /**
   * §6.2's promises at the end of the run, by id.
   *
   * Carried out of the state rather than reduced to a count because the ids
   * are content: `p2_respect` is the one §6.2 names, and a summary that said
   * "1 of 1 kept" would make the next promise invented here invisible.
   */
  promises: Record<string, 'open' | 'kept' | 'failed'>
  /** Actions taken, for a golden replay. */
  actions: Action[]
  aborted?: string
}

/** The position an era was opened with — the state a handover arrived at. */
export interface EraOpenRecord {
  era: EraId
  year: number
  cash: number
  notes: number
  debt: number
  fleetRep: number
  recognition: number
  hi: Record<HiComponent, number>
  hasEngine: boolean
  prejudice: boolean
}

// ---------------------------------------------------------------------------

/**
 * §6.1 "Starting state (Spring 1948)", line by line.
 *
 * Every value here is the guide's, not a default. The campaign starts in debt:
 * ten cambiali of 24 coins, one due each season, against 25 in cash. A family
 * that fishes its way clear is the M1 exit criterion (§14.3), and it can only
 * be tested against the balance the guide actually wrote down.
 */
export function createCampaignState(options: CampaignOptions): GameState {
  const crew = options.crew ?? ['bepi', 'nina']
  const era = options.eras?.[0] ?? 'e1'
  // §6: the calendar opens in the era's year. This was a literal 1948 written
  // into the state, so a campaign could not open in any other year and the era
  // on the state was decoration. It is `eraStartYear` now, and `era` is the
  // caller's choice, which is what makes §6.2 reachable at all.
  const startYear = eraStartYear(era)
  const state: GameState = {
    version: 1,
    seed: options.seed,
    era,
    date: { year: startYear, season: 'spring', day: 1 },
    phase: 'dawn',
    cash: options.startingCash ?? ERA1.cash,
    notes: [],
    boat: {
      // "All components 100 (gear 90)" — the gear is already worked in.
      condition: { ...ERA1.boatCondition },
      hi: { ...ERA1.hi },
      hold: ERA1.hold,
      hasEngine: false,
      hasIceBox: false,
      hasRadio: false,
      gearType: 'net',
      fiberglass: false,
      syntheticSails: false,
    },
    sail: {
      baseColor: 'salt_white',
      pattern: 'bands_2',
      patternColor: 'ochre',
      symbol: 'initials',
      symbolColor: 'pitch_black',
      symbolPosition: 'center',
    },
    recognition: ERA1.recognition,
    family: { morale: 60, heir: { id: 'nina', seaCall: 0, shoreCall: 0 }, crew },
    reputation: { ...ERA1.reputation },
    partnership: ERA1.partnership,
    banks: { ...ERA1.banks },
    heirloom: 'penelo',
    knowledge: { owner: [...STARTING.knowledge], taughtToHeir: [] },
    contracts: [],
    catchStore: [],
    flags: {},
    promises: {},
    log: [],
    // Fresh register: the workshop log starts empty and accrues from live
    // yard work; the initial historical entries the UI used to hardcode are
    // cosmetics the store can re-add on top of an empty state.
    workshopLog: [],
    landLog: [],
    // "1 scar (delivery)" — the boat has a history before the first sortie.
    scars: [
      {
        id: 'scar_delivery',
        era: 'prologue',
        date: { year: startYear, season: 'spring', day: 1 },
        component: 'hull',
        region: 0,
        cause: 'age',
        severity: 'minor',
        repair: 'none',
        logRef: 'log_delivery_voyage',
      },
    ],
    rng: createStreams(options.seed, dayIndex(startYear, 'spring', 1)),
  }
  // §6.1 "cambiali × 24 coins, one due each season from Summer 1948". The
  // guide says ten; `era1.notes` says six, which is what the sweep in
  // BALANCE_LOG.md measured, and the count and amount live there so the sweep
  // could move them without touching this file.
  //
  // Seeded only in the era §6.1 describes, and that guard was not optional.
  // `seedBoatNotes` dates the schedule from `state.date`, so a cold start in
  // 1959 wrote six *brand new* 24-coin cambiali due from Summer 1959: a
  // family that had been paying the boat off for eleven years arriving at the
  // engine era with the same fresh debt it opened Era I with, and every Era II
  // measurement reading that debt as a load it chose. §6.2's starting state is
  // "carried over from Era I" — a family that has been carrying it.
  if (era === 'e1') {
    seedBoatNotes(state, {
      count: ERA1.notes.count,
      amount: ERA1.notes.amount,
      creditor: ERA1.notes.creditor,
      firstDue: FIRST_DUE_SEASON,
    })
  }
  return state
}

/**
 * Play one campaign.
 *
 * A single loop over days, with a season settlement every time the calendar
 * crosses a boundary. The day budget is checked twice: once as a day cap so a
 * bot bug cannot run forever, and once as a step cap inside a single day.
 */
export function playCampaign(options: CampaignOptions, profile: BotProfile): CampaignResult {
  const state = createCampaignState(options)
  // §6: the eras to cross, in order. One era is the ordinary case and is what
  // every §14.3 target is written against; two or three is the transition, and
  // the handover between them is the thing this is here to measure.
  const eras = options.eras && options.eras.length > 0 ? options.eras : ['e1' as EraId]
  // §6's calendar, not a day count: an era occupies its first chapter-year to
  // its last (§6.1: 1948 to 1956), and the years in between are the interludes
  // §4.6 auto-simulates. `options.years` is how many of the era's chapter-years
  // this run plays, so the bound follows the era table rather than a constant
  // the guide never wrote.
  const spanYears = eras.reduce((sum, era) => sum + eraSpanYears(era, options.years), 0)
  const maxDays = options.maxDays ?? spanYears * 22 + 30
  // The calendar year the era being played ends in, which is its last
  // chapter-year: a winter of four days instead of six cannot move it, and an
  // era that opens in 1959 is bounded by 1966 rather than by 1961.
  const eraEndYear = (index: number): number => eraEndYearOf(eras[index]!, options.years)
  let eraIndex = 0

  // §5.10's "up to 2 pair days per week", counted per campaign week. It is a
  // rule about how often the boat may fish as a pair rather than a fact about
  // the family, and §5.10 does not say it survives a save, so it lives beside
  // the run and not on the state.
  const pairDaysThisWeek = new Map<number, number>()

  const result: CampaignResult = {
    seed: options.seed,
    bot: options.bot,
    finalCash: state.cash,
    finalBank: { ...state.banks },
    finalHi: { ...state.boat.hi },
    finalCondition: { ...state.boat.condition },
    finalHasEngine: state.boat.hasEngine,
    finalCrew: [...state.family.crew],
    paidAllNotes: false,
    paidAllNotesEver: false,
    sinkings: 0,
    totalSorties: 0,
    totalGross: 0,
    totalDays: 0,
    bankSeized: 0,
    days: [],
    seasons: [],
    handovers: [],
    finalEngineLoan: null,
    eras: [
      {
        era: state.era,
        year: state.date.year,
        cash: state.cash,
        notes: state.notes.length,
        debt: state.notes.reduce((sum, n) => sum + n.amount, 0),
        fleetRep: state.reputation.fleet,
        recognition: state.recognition,
        hi: { ...state.boat.hi },
        hasEngine: state.boat.hasEngine,
        prejudice: state.flags.fleetPrejudice === true,
      },
    ],
    purchases: [],
    installDaysLost: 0,
    prejudiceSeasons: 0,
    // Seeded to zero for every era this run plays, so `seasonsPracticeActive[e3]`
    // is a number whoever reads it. A key that only appears when the practice
    // fires makes "never adopted" and "not measured" the same value, and the
    // harness would read a missing key as a pass.
    seasonsPracticeActive: Object.fromEntries(eras.map((e) => [e, 0])),
    bedsAtEnd: {},
    bedsEverCollapsed: false,
    strictSievedHauls: 0,
    strictSieveSacks: 0,
    toninoLoans: 0,
    toninoLoansRepaid: 0,
    promises: {},
    interludes: [],
    actions: [],
  }

  // §9.4's `e1_remo_asks_work` hires a hand into `family.crew`, and every dawn
  // after that has to sail with him — so the roster is read from the state at
  // the sea branch below rather than captured once here. The opening roster is
  // `createCampaignState`'s; a hire appends to the state's own copy of it.
  let season: Season = state.date.season
  let year = state.date.year
  let seasonGross = 0
  let seasonSpent = 0
  let seasonEarned = 0
  let seasonDays = 0
  let seasonSorties = 0
  let paidAllNotesEver = true
  let steps = 0
  // §4.6: the interlude being auto-simulated, if any. Opened when the calendar
  // leaves a chapter-year for a year that is not one, and closed when it comes
  // back to one; the summary is appended then, so what the years in between did
  // to the books is a record rather than a silence.
  let interlude: OpenInterlude | null = null

  for (let day = 0; day < maxDays; day++) {
    // The era's years are up: hand the boat over, or stop. The check reads the
    // calendar and the era table rather than a day count, so a winter that is
    // four days instead of six cannot move the boundary and an era that opens
    // in 1959 is bounded by 1966 (§6.2's last chapter-year).
    //
    // Strictly greater, because `eraEndYear` is the era's last chapter-year and
    // that year is *played*: §6.1's 1956 table is a chapter-year like any other,
    // and `>=` stopped the run on 1 January 1956 without ever sailing it.
    if (year > eraEndYear(eraIndex)) {
      if (eraIndex >= eras.length - 1) break
      const from = state.era
      const to = eras[eraIndex + 1]!
      result.handovers.push(applyHandover(state, from, to))
      eraIndex += 1
      year = eraStartYear(to)
      season = 'spring'
      state.date = { year, season, day: 1 }
      result.eras.push({
        era: to,
        year,
        cash: state.cash,
        notes: state.notes.length,
        debt: state.notes.reduce((sum, n) => sum + n.amount, 0),
        fleetRep: state.reputation.fleet,
        recognition: state.recognition,
        hi: { ...state.boat.hi },
        hasEngine: state.boat.hasEngine,
        prejudice: state.flags.fleetPrejudice === true,
      })
    }
    if (++steps > MAX_CAMPAIGN_STEPS) {
      result.aborted = `exceeded ${MAX_CAMPAIGN_STEPS} steps`
      break
    }

    const { year: y, season: s, day: d } = state.date
    const index = dayIndex(y, s, d)
    // The day is a pure function of (seed, date), so streams are rebuilt from
    // the calendar rather than carried: replaying a date replays the day. The
    // state captured at the end of the loop below is what a save would hold.
    const streams = dayStreams(options.seed, index) as SeaStreams
    const { context, forecast } = beginDay(state, streams)

    // §6.2's beats, on the dawn they are written for. The engine is a decision
    // and not a purchase this code makes: `quickRepairs` is the bot's own
    // disposition — §5.8's careful yard against §5.8's quick mechanic — and
    // §5.16's engine row is the same trade one size up.
    for (const beat of eraBeats(state, profile.quickRepairs)) {
      result.purchases.push(beat)
      // §5.16: the install costs days and a season is six of them (§5.1), so a
      // careful install spends five days of the spring in the yard. A purchase
      // that cost only coins would be a purchase with no decision in it, and
      // `installDaysLeft` is what makes the days bite: the boat is ashore for
      // the next `days` dawns and does not sail through any of them.
      if (beat.days > 0) {
        state.flags.installDaysLeft = beat.days
        result.installDaysLost += beat.days
      }
    }

    const rng = streams.events.fork(`decide-${y}-${s}-${d}`)
    const view: BotView = {
      state,
      profile,
      rng,
      fleetRatio: context.fleet.signal.ratio,
      visibleTension: visibleForecastTension(forecast),
    }

    const record: DayRecord = {
      date: { ...state.date },
      sailed: false,
      blocks: 0,
      hauls: 0,
      crates: 0,
      grossCoins: 0,
      soldCoins: 0,
      storms: 0,
      endedAt: 'arrived',
      escorts: 0,
      nightsAtSea: 0,
      repairCoins: 0,
      repairCredit: 0,
      visibleTension: view.visibleTension,
      cash: state.cash,
      eventFired: undefined,
      // §4.6: a day of an interlude the game played for itself. The bot sails it
      // and the settlement takes it like any other; the mark is what a save
      // compresses into §6.1's "Auto-sim of 3 years", and what a promise like
      // `p1_pay_for_her` is read against — notes mature in these years too.
      autoSimmed: !isChapterYear(state.era, state.date.year, options.years),
    }
    interlude = trackInterlude(state, result, options.years, interlude)
    // Whether the pescheria was open when the boat came in. True on a land day
    // and on any day the store held nothing but older catch.
    let marketOpen = true

    // The yard comes before the sea. §5.7.2 spends 3 gear points a haul, so a
    // bot that fishes until the net is gone has no campaign left; the repair is
    // a land slot spent before the decision, not a rescue after it.
    //
    // The guard is what makes §5.8's time column real. `quoteRepair` has always
    // computed "1 day per 15 points (boat unavailable)" and nothing read it, so
    // a mend cost coins and no time, and a bot that visited the yard on every
    // dawn came away with a boat mended to 72 by lunchtime, repeatedly, at
    // 18-33 coins a visit — §5.7.2's 3 points a haul putting it back under the
    // threshold about two days later. A careful family spent 973 coins and 2003
    // more on credit in Era I, 41% of everything it sold, and finished with a
    // hull at 12 and a net at 7.
    //
    // A boat already in the yard is not sent back in, so a two-day mend costs
    // two dawns rather than two for every dawn of its duration. Charging the
    // days without the guard is strictly worse than the original bug: the
    // family would be billed for the same work on each day of doing it.
    const inTheYard = ((state.flags.installDaysLeft as number | undefined) ?? 0) > 0
    const repaired = inTheYard
      ? { coins: 0, credit: 0, component: undefined, days: 0 }
      : visitSquero(state, profile)
    record.repairCoins = repaired.coins
    record.repairCredit = repaired.credit
    record.repaired = repaired.component
    seasonSpent += repaired.coins

    // §5.8: the boat is unavailable for the mend and those dawns are not
    // sailing days. Shared with §5.16's engine, which means the same thing.
    if (repaired.days > 0) {
      state.flags.installDaysLeft = repaired.days
      result.installDaysLost += repaired.days
    }

    // §5.15.2's land events. Calendar festivals fire when a playable day
    // falls on their real date, wherever the boat sleeps that night — the
    // fair is the village's. The conditional walk runs first (priority order
    // in data), the 30% random draw last; at most one non-story event fires
    // per phase. The bots pick by their characters; the table prices both
    // choices.
    let firedToday = runDateEvents(state, record, result.bot)
    if (!firedToday) firedToday = runConditionalEvents(state, record, result.bot, 'land')

    // §5.16's install days: the boat is in the yard, not on the water. The
    // check is outside `shouldSail` because a bot that would not have sailed
    // anyway should not be charged a day it spent ashore by choice, and this
    // day is not a day of choice.
    const installing = ((state.flags.installDaysLeft as number | undefined) ?? 0) > 0
    if (installing) {
      state.flags.installDaysLeft = (state.flags.installDaysLeft as number) - 1
      record.endedAt = 'arrived'
    } else if (capitaneriaInspection(state, true)) {
      // §5.14's distrusted capitaneria: "inspections (lose a day)". The
      // harbour authority boards a boat it has stopped trusting, and the day
      // it takes is the day the boat was going to spend at sea — the loss is
      // a lost sortie, not an abstraction. The check sits beside §5.16's
      // install days for the same reason: a family ashore by choice or by
      // weather is not inspected into a worse one.
      record.endedAt = 'arrived'
    } else if (shouldSail(view)) {
      // §5.19.1 made the dredge mandatory, so a converted boat has nothing but
      // beds to fish: the nets are gone and the era is the beds.
      const zone = chooseZone(view, state.boat.gearType === 'dredge' ? BED_ZONES : FISHING_ZONES)
      // §5.10: up to two pair days a week. The week is the campaign's own
      // `dayIndex` week, so it survives a season that is six days and one that
      // is four, and a bot cannot count it off the date.
      const week = Math.floor(index / DAYS_PER_SEASON)
      const paired = shouldPair(view, zone, pairDaysThisWeek.get(week) ?? 0)
      if (paired) pairDaysThisWeek.set(week, (pairDaysThisWeek.get(week) ?? 0) + 1)
      const prep: Action = {
        type: 'PREP_SORTIE',
        zone,
        // §5.3.5: the pool is 4 + 2 a crew, and §5.10's partner is a crew. The
        // pair boat sails with three, which is ten points of stamina against
        // the eight of a solo sortie — and stamina is what a long day runs out
        // of, not coins. Without this the shared hold is bought and the day is
        // still lost to an exhausted crew on the way home. The roster is the
        // state's, so a hand hired by §9.4's `e1_remo_asks_work` sails with
        // everyone else and is paid for in `paySortieCosts`.
        crew: paired ? [...state.family.crew, 'tonino'] : state.family.crew,
        paired,
        provisions: profile.chaos > 0 && rng.chance(0.3) ? 'short' : 'standard',
        // §5.16: 1 coin a block with the engine running, bought for the leg the
        // forecast cannot vouch for. A boat without one sails, as it always has.
        fuel: fuelToBuy(view, zone),
      }
      seasonSpent += paySortieCosts(state, prep.provisions, prep.fuel)
      record.sailed = true
      record.zone = zone

      const run = runDay(state, streams, context, view, prep, result)
      record.blocks = run.blocks
      record.hauls = run.hauls
      record.storms = run.storms
      record.crates = run.crates
      record.grossCoins = run.gross
      record.endedAt = run.ended
      record.escorts = run.escorts
      record.nightsAtSea = run.nightsAtSea
      marketOpen = run.beforeMarket
      seasonSorties += 1
      seasonGross += run.gross
    } else {
      // A land day. §4.3 has three action slots and the locations are not
      // implemented; what matters for the economy is that the day happened and
      // cost nothing but the opportunity. Nothing new to sell, and whatever is
      // in the store is sold at dawn with the market open. §5.15.2's random
      // land draw runs here, on the visit to the village a land day is.
      record.endedAt = 'arrived'
      runRandomEvent(state, rng, record, result.bot, record.eventFired !== undefined)
    }

    // The market runs once per day, on the same day the catch came in. A crate
    // that missed the window is held and sold at the next dawn, which
    // sellAll works out per crate rather than for the whole store.
    if (state.catchStore.some((c) => !c.sold)) {
      const sale = sellAll(state, {
        era: state.era,
        season: state.date.season,
        supply: context.fleet.supply,
        iceBox: state.boat.hasIceBox,
        beforeMarket: marketOpen,
        villageRep: state.reputation.village,
        pescheriaRep: state.reputation.pescheria,
        rng: streams.market,
      })
      record.soldCoins = sale.coins
      seasonEarned += sale.coins
      tallyPescheriaSales(state, sale)
      if (sale.spoiled.length > 0) {
        // §5.6.4's discard is the waste the counter watches rot through its
        // wall: one entry per day it watched waste happen, whether one crate
        // rotted or ten — the standing charges the season once, not per crate.
        addSeasonTally(state, 'pescheriaSpoilage', 1)
      }
    }

    // The day is closed: the sale has been paid, so this is the money the
    // household actually holds before the night.
    record.cash = state.cash
    result.days.push(record)
    result.totalDays += 1
    seasonDays += 1
    if (record.endedAt === 'sunk') result.sinkings += 1
    // §5.9.2's "first sortie ≥ 30 coins": the flag the conditional table
    // reads. The sea loop's salvage discard is the other writer — see the
    // CARD_DISCARDED arm of `tally` for e1_lost_gear_owner's "after
    // `lost_gear`". Both live here rather than in the engine because they
    // are facts the campaign observed, not facts an event choice made.
    if (record.soldCoins > 0) state.flags.lastSaleCoins = record.soldCoins
    if (record.sailed) state.flags.sortiesSailed = Number(state.flags.sortiesSailed ?? 0) + 1

    // §5.9.3: a sortie is worth remembering, and how much depends on how far
    // it went. Counted for every sortie that sailed, because the table says
    // "sortie in" and the fleet saw the boat leave either way — the decay at
    // the end of the season is what makes the ledger not run away. A land day
    // is worth nothing here: nobody remembers a boat that stayed in.
    if (record.zone !== undefined) {
      state.recognition +=
        (ZONES[record.zone]?.distance ?? 0) > 1 ? RECOGNITION.farSortie : RECOGNITION.nearSortie
    }

    // The season's ledger for §5.14, tallied here because this is the only
    // place that sees a whole day. `settleSeason` reads it at step 7 and spends
    // it, so nothing here has to know when the season ends.
    addSeasonTally(state, 'fleetEscorts', record.escorts)
    addSeasonTally(state, 'fleetNightsAtSea', record.nightsAtSea)
    if (record.endedAt === 'stranded') addSeasonTally(state, 'fleetStrandings', 1)
    if (record.endedAt === 'sunk') addSeasonTally(state, 'fleetSinkings', 1)
    result.totalGross += record.soldCoins
    state.sortie = undefined
    // §13.8: the live generators go in the save, not the date. This is the
    // state a resume would need to land on the same card.
    state.rng = captureState(streams)

    // Night → next day, and a settlement when the season turns. A winter is
    // shorter than the other three (§5.1), so the rollover is the only place
    // the calendar is not a plain +1.
    if (d >= daysInSeason(season)) {
      // §9.4's `e1_tonino_loan` comes due here, before the season is settled:
      // the partner's coin is income and arrives while there is still a
      // household to spend it on. It is the same day's `events` stream, so a
      // replay of the date rolls the same dice.
      collectToninoLoan(state, streams.events, result)
      // §5.19.4's season settlement, spent before `settleSeason` reads the
      // ground: the beds are a bank group like any other and a family that
      // has just arrived has this season's take to answer for.
      settleClamBeds(state, season)
      // §5.12.4's seizure is the player's choice of three prices; a bot has to
      // be told which one it is, or the guide's menu collapses onto the gear
      // every time and a family that is already broke can never fish again.
      const settlement = settleSeason(state, { season, year }, profile.seizureLoss)
      // §6.2's `fleet_prejudice`: after the season's drift, not before it, so
      // a season that ends at 61 is counted as a season the cap bit. Called
      // twice — the settlement and the mid-season one — because the cap is a
      // season-boundary rule and both places are a season boundary.
      capFleetReputation(state)
      if (state.flags.fleetPrejudice === true) result.prejudiceSeasons += 1
      // §5.5.3's practice, counted where the season turns. §14.3's Era III row
      // asks for offshore bank health "with the §5.5.3 practice active ≥ 4
      // seasons", which is a claim about a run's whole era rather than a season,
      // so the campaign has to carry the count or the harness cannot filter on
      // it.
      if (state.flags.fleetPracticeActiveSeason === true) {
        result.seasonsPracticeActive[state.era] = (result.seasonsPracticeActive[state.era] ?? 0) + 1
      }
      if (settlement.overdueNotes > 0) paidAllNotesEver = false
      if (settlement.seized) result.bankSeized += 1
      result.seasons.push({
        season,
        year,
        days: seasonDays,
        sorties: seasonSorties,
        grossCoins: seasonGross,
        spentCoins: seasonSpent,
        earnedCoins: seasonEarned,
        settlement,
        endingCash: state.cash,
        bankAfter: { ...state.banks },
      })
      const advanced = advanceSeason(season, year)
      season = advanced.season
      year = advanced.year
      seasonDays = 0
      seasonSorties = 0
      seasonGross = 0
      seasonSpent = 0
      seasonEarned = 0
      state.date = { year, season, day: 1 }
    } else {
      state.date = { year, season, day: d + 1 }
    }
  }

  // A campaign that ends mid-season still owes a settlement, or the last
  // season's money never gets spent and the notes never come due.
  if (seasonDays > 0) {
    // The campaign can end mid-season, and a loan outstanding when the boat
    // puts the last day in is a loan the era closed on: the settlement that
    // follows is the one that collects it, on the same date's stream the loop
    // above would have used.
    collectToninoLoan(
      state,
      dayStreams(options.seed, dayIndex(year, season, daysInSeason(season))).events,
      result,
    )
    const settlement = settleSeason(state, { season, year }, profile.seizureLoss)
    capFleetReputation(state)
    if (settlement.overdueNotes > 0) paidAllNotesEver = false
    if (settlement.seized) result.bankSeized += 1
    result.seasons.push({
      season,
      year,
      days: seasonDays,
      sorties: seasonSorties,
      grossCoins: seasonGross,
      spentCoins: seasonSpent,
      earnedCoins: seasonEarned,
      settlement,
      endingCash: state.cash,
      bankAfter: { ...state.banks },
    })
  }

  // A campaign can end inside an interlude — the era after it never comes, or
  // the day net stops the loop — and an interlude that is never closed is a
  // summary nobody can read. It closes on the year the campaign stopped in.
  interlude = trackInterlude(state, result, options.years, interlude)
  result.totalSorties = result.days.filter((d) => d.sailed).length
  result.finalCash = state.cash
  result.finalBank = { ...state.banks }
  result.finalHi = { ...state.boat.hi }
  result.finalCondition = { ...state.boat.condition }
  result.finalHasEngine = state.boat.hasEngine
  // A copy, like `promises` below: the state keeps mutating inside a harness
  // that reuses it, and a roster that aliased it would report the next run's.
  result.finalCrew = [...state.family.crew]
  // §5.19's two answers, read where the campaign stopped. A campaign that never
  // reached Era IV has no beds and no sieves, and both say so as zeroes rather
  // than as a missing field, so a harness row over an e1 chain reads "never
  // collapsed" instead of throwing.
  result.bedsAtEnd = Object.fromEntries(
    Object.entries(state.beds ?? {}).map(([id, bed]) => [id, bed.biomass]),
  )
  result.bedsEverCollapsed = state.flags.bedsEverCollapsed === true
  result.strictSievedHauls = Number(state.flags.strictSievedHauls ?? 0)
  result.strictSieveSacks = Number(state.flags.strictSieveSacks ?? 0)
  // §5.16's loan is the one note with a term longer than an era, so what is
  // left on it when the run ends is the read of whether Era II was affordable.
  const engineNote = state.notes.find((n) => n.creditor === 'bank')
  result.finalEngineLoan = engineNote
    ? engineNote.amount
    : result.purchases.some((p) => p.loanId)
      ? 0
      : null
  result.paidAllNotes = state.notes.length === 0
  result.paidAllNotesEver = paidAllNotesEver
  // A copy and not the live bag: the state goes on mutating after the run
  // returns inside a harness that reuses it, and a summary that aliased it
  // would report whatever the next run did to it.
  result.promises = { ...state.promises }
  return result
}

// ---------------------------------------------------------------------------

interface DayRun {
  blocks: number
  hauls: number
  storms: number
  crates: number
  gross: number
  ended: 'arrived' | 'sunk' | 'stranded'
  /** §5.1: the boat was in before B7, so the pescheria took the catch. */
  beforeMarket: boolean
  /** §5.2.4.3: fleet boats that sailed with this one today. */
  escorts: number
  /** §5.1: nights the boat spent at sea. */
  nightsAtSea: number
}

function runDay(
  state: GameState,
  streams: SeaStreams,
  context: SeaContext,
  view: BotView,
  prep: Action,
  result: CampaignResult,
): DayRun {
  const input = { state, streams, context }
  const run: DayRun = {
    blocks: 0,
    hauls: 0,
    storms: 0,
    crates: 0,
    gross: 0,
    ended: 'arrived',
    beforeMarket: true,
    escorts: 0,
    nightsAtSea: 0,
  }
  // Mid-day the bot acts on the live day, not on the dawn snapshot.
  const dayView: BotView = { ...view, rng: streams.events, state }

  const apply = (action: Action): void => {
    const { emitted } = seaStep(input, action)
    result.actions.push(action)
    tally(state, run, emitted)
  }

  apply(prep)
  for (let i = 0; i < MAX_DAY_ACTIONS; i++) {
    const sortie = state.sortie
    if (!sortie) break
    if (sortie.phase === 'arrived' || sortie.phase === 'sunk' || sortie.phase === 'stranded') break
    const action = nextAction(dayView)
    if (!action) break
    try {
      apply(action)
    } catch {
      // An illegal action from a bot is a bot bug, not a player one. Ending the
      // day is the right response: the harness reports the rate, and one bad
      // day does not invalidate the other 9,999 runs.
      result.aborted = result.aborted ?? `illegal action ${action.type}`
      break
    }
  }

  run.blocks = state.sortie?.block ?? 0
  run.ended = (state.sortie?.phase ?? 'arrived') as DayRun['ended']
  if (run.ended !== 'arrived') run.beforeMarket = false
  return run
}

function tally(state: GameState, run: DayRun, emitted: EmittedEvent[]): void {
  for (const e of emitted) {
    switch (e.type) {
      case 'HAUL_DRAWN':
        run.hauls += 1
        break
      // §5.3.4's salvage card: the conditional table's e1_lost_gear_owner is
      // "after `lost_gear`", so the campaign writes the flag the condition
      // reads. The sea loop's own +1 salvage coin (balance.json's "effect:
      // salvage: +1 coin") is the sea half; the table is the shore half.
      case 'CARD_DISCARDED':
        if (e.cardId === 'lost_gear') state.flags.lostGearHauled = true
        break
      case 'STORM':
        run.storms += 1
        break
      case 'ESCORT_SAILING':
        if (e.escorted) run.escorts += 1
        break
      case 'NIGHT_AT_SEA':
        run.nightsAtSea += 1
        break
      case 'ARRIVED':
        run.crates = e.crates
        run.gross = e.crates
        run.beforeMarket = e.beforeMarket
        break
      // §5.19.3's take, on the day it was spent. The bed is charged inside the
      // sortie; this is the season's bill, accumulated where the sortie ends
      // because the sortie ends before the season does.
      case 'SIEVE_CHOSEN': {
        const take = (state.flags.clamBedTake ?? {}) as Record<string, number>
        take[e.bedId] = (take[e.bedId] ?? 0) + e.take
        state.flags.clamBedTake = take
        // §14.3's second Era IV row names the strict sieve, so the campaign has
        // to be able to show a family actually used it rather than trust the
        // profile's label: a row measured on a bot that was told to be strict
        // and never dredged would read as a family that spared the beds.
        if (e.choice === 'strict') {
          addSeasonTally(state, 'strictSievedHauls', 1)
          addSeasonTally(state, 'strictSieveSacks', e.sacks)
        }
        break
      }
      default:
        break
    }
  }
}

/**
 * §5.19.4's season settlement for the beds, and the season's take.
 *
 * The take is accumulated on `state.flags` rather than on the sortie because
 * the sortie is gone by the time the season turns: a dredge day that ended on
 * the ninth and a settlement on the tenth are the same bill. It lives in flags
 * beside §5.5.2's `playerBankNet` for the same reason and is spent the same
 * way — a haul is a decision, the ground's response is a season.
 */
function settleClamBeds(state: GameState, season: Season): void {
  if (!state.beds) return
  const take = (state.flags.clamBedTake ?? {}) as Record<string, number>
  const beds = settleBeds(state, season, take)
  delete state.flags.clamBedTake
  // Two different questions, and the guide asks both. §14.3's Era IV rows are
  // "at least one bed collapsed", which is a claim about the era; §6.4's
  // `p4_dont_kill_the_beds` is "no bed collapsed at the end of 1989", which is
  // a claim about a date. A bed that went down in 1986 and came back has
  // answered the first and failed the second, so they are not one counter.
  if (collapsedBeds(beds).length > 0) state.flags.bedsEverCollapsed = true
}

// ---------------------------------------------------------------------------

/**
 * §5.14's pescheria tally, written where the sale happened.
 *
 * What the counter bought, in crates that were still worth full freshness
 * when it bought them (§5.6.4 day 0). A crate held overnight sold at ×0.7 or
 * worse, which is the counter's opinion already expressed in coins, so it
 * earns no standing on top.
 *
 * A function of its own because the tally is the rule, and a rule that only
 * the campaign happens to run is a rule the M1 lab's settlement summary
 * cannot show: both sell through `sellAll` and both must read the sale the
 * same way, or the summary is a picture of a different game.
 */
export function tallyPescheriaSales(state: GameState, sale: SaleResult): void {
  for (const line of sale.lines) {
    if (line.buyer === 'pescheria') {
      const crate = state.catchStore.find((c) => c.cardId === line.crateId)
      if (crate && daysSince(crate, state.date) === 0) {
        addSeasonTally(state, 'pescheriaFreshSales', 1)
      }
    }
  }
}

/**
 * Add to one of the season's fleet tallies, which `settleSeason` reads at
 * §5.12.3 step 7 and then spends.
 *
 * A function for `state.flags[key] = (state.flags[key] ?? 0) + n` because there
 * are four of them and the type of the bag is a union; a cast on every line
 * would be four chances to spell a key wrong, and a key that is wrong is a
 * tally that quietly stops counting.
 */
function addSeasonTally(state: GameState, key: string, n: number): void {
  if (n === 0) return
  const current = state.flags[key]
  state.flags[key] = (typeof current === 'number' ? current : 0) + n
}

/** §4.6: an interlude while the campaign is inside it. */
interface OpenInterlude {
  era: EraId
  from: number
  cashBefore: number
  notesBefore: number
}

/**
 * §4.6's interlude bookkeeping, once a day.
 *
 * An era is a list of chapter-years with stretches of calendar between them
 * (§6.1: 1948, then 1949-1951, then 1952, then 1953-1955, then 1956), and the
 * stretches are the interludes the guide auto-simulates. The loop plays them
 * with the same bot — a household that stopped fishing for three years would
 * be a household that starved through an interlude the guide calls a summary —
 * and this is what records that they happened, so §6.1's promises ("all 10
 * boat notes paid") can be read against a whole era instead of against the
 * twelve seasons a chapter-year holds.
 */
function trackInterlude(
  state: GameState,
  result: CampaignResult,
  chapterYears: number,
  open: OpenInterlude | null,
): OpenInterlude | null {
  const inChapterYear = isChapterYear(state.era, state.date.year, chapterYears)
  if (inChapterYear) {
    if (!open) return null
    const to = state.date.year - 1
    // The seasons are counted from the settlements the loop actually made, not
    // from the calendar: four a year is the shape of the year, and a year the
    // loop only half-played would otherwise claim four seasons it never had.
    result.interludes.push({
      era: open.era,
      from: open.from,
      to: Math.max(open.from, to),
      cashBefore: open.cashBefore,
      cashAfter: state.cash,
      notesBefore: open.notesBefore,
      notesAfter: state.notes.length,
      seasons: result.seasons.filter((s) => s.year >= open.from && s.year <= to).length,
    })
    return null
  }
  if (open) return open
  return {
    era: state.era,
    from: state.date.year,
    cashBefore: state.cash,
    notesBefore: state.notes.length,
  }
}

export function paySortieCosts(
  state: GameState,
  provisions: 'standard' | 'short',
  fuel = 0,
  crew: readonly string[] = state.family.crew,
): number {
  // §5.12.2: provisions 2 coins, or 0 for short rations.
  //
  // §5.3.5: a hired hand is paid a sortie, not a purchase. §9.4's Remo is the
  // guide's own price — "crew +1, 4/sortie" — and `economy.hiredSailorPerSortie`
  // is where it lives per era. Only the hands the table marked `hired` are
  // charged: Bepi and Nina sail for the family's share and Tonino sails for a
  // share of the hold (§5.10), so a crew of three is not three wages.
  //
  // §5.16: fuel is 1 coin a block bought before the boat leaves, not a running
  // cost charged as it is spent. That is the whole shape of the rule — the
  // family decides how much of the crossing to pay for in advance, and can
  // always choose to sail instead.
  const wages = hiredHands(state, crew) * hiredSailorWage(state.era)
  const spent =
    (provisions === 'standard' ? PROVISIONS.standard : PROVISIONS.short) +
    fuel * FUEL_PER_BLOCK +
    wages
  state.cash -= spent
  return spent
}

/**
 * How many of the hands sailing today are paid ones.
 *
 * `flags.hiredCrew` is the list the event table writes, so the answer is a
 * membership question rather than a judgement about who looks like hired help:
 * a save that hires Remo in spring 1948 still has him on the roster when the
 * settlement lands in winter, and the wage is owed for every sortie in
 * between.
 */
function hiredHands(state: GameState, crew: readonly string[]): number {
  const hired = state.flags.hiredCrew
  if (!Array.isArray(hired) || hired.length === 0) return 0
  return crew.filter((id) => hired.includes(id)).length
}

function daysInSeason(season: Season): number {
  return balanceSeasonDays(season)
}

/** The two counters `collectToninoLoan` writes, and all a test needs to hand it. */
export interface ToninoLoanTally {
  toninoLoans: number
  toninoLoansRepaid: number
}

/**
 * §9.4's `e1_tonino_loan`, at the end of the season it was made in.
 *
 * "Tonino asks 20 coins. *Lend* (partnership +5; repaid next season 80% chance)"
 * — the lend hands the coins over now and the table leaves the rest of it to a
 * roll, which is the one part of the line that is not an effect. The choice
 * therefore writes what is owed as a flag (`toninoOwed`) and this settles it,
 * which is also why it is not a cambiale: §5.12.4's book is what the family
 * owes, and §5.12.4's partner row is the family borrowing from Tonino, which is
 * the other direction of the same two boats.
 *
 * The 20 is read off the flag and not off the balance, because the flag is
 * where the table wrote it: the amount is the guide's line, and the only number
 * that is a rule is the chance it comes back.
 *
 * The rng is the structural `{ chance }` the event engine's own draw takes,
 * not the `Rng` class, so a test can hand it the two answers — repaid, not
 * repaid — without inventing a generator.
 */
export function collectToninoLoan(
  state: GameState,
  rng: { chance(p: number): boolean },
  result: ToninoLoanTally,
): void {
  const owed = Number(state.flags.toninoOwed ?? 0)
  if (!(owed > 0)) return
  delete state.flags.toninoOwed
  const repaid = rng.chance(TONINO_REPAY_CHANCE)
  if (repaid) state.cash += owed
  result.toninoLoans += 1
  result.toninoLoansRepaid += repaid ? 1 : 0
  state.log.push({
    id: `log_${state.log.length + 1}_log.event.e1_tonino_loan`,
    owner: 'bepi',
    date: { ...state.date },
    era: state.era,
    templateKey: repaid ? 'log.event.e1_tonino_loan_repaid' : 'log.event.e1_tonino_loan_unpaid',
    vars: { amount: owed },
    importance: 1,
  })
}

/**
 * One visit to the yard (§5.8), the cheapest thing that keeps the boat fishing.
 *
 * The order is: anything under the replacement threshold is replaced, because
 * under 20 the gear cannot haul at all; otherwise the most degraded component
 * is topped back up to 70, traditional for a bot that cares about history and
 * quick for one that would rather keep the day.
 *
 * Cash first, then the yard's own credit. The credit branch is the important
 * one: §5.7.2's 3 points a haul against §5.8's 1.5 a point means a hard-working
 * boat needs more mending than a season's gross on a bad day, and a family that
 * cannot pay is left with a dead net and no way to earn. Borrowing from the
 * squero is the guide's own answer, and it is a cambiale like any other.
 *
 * The reserve is `profile.cashReserveSeasons` of living costs, plus whatever
 * the boat already owes and has not paid. That second half is §14.1's cautious
 * bot "pays notes first", and it is the rule that decides whether a family
 * climbs out of §6.1's opening debt or compounds it: a household that mends nets
 * with the money due on the boat arrives at §5.12.3's settlement unable to pay,
 * takes a strike, and the strike compounds. Reserving the note is what stops
 * the repair from eating it.
 */
export function visitSquero(
  state: GameState,
  profile: BotProfile,
): { coins: number; component?: ComponentId; credit: number; days: number } {
  const worst = WORN_ORDER.map((c) => ({ c, v: state.boat.condition[c] ?? 100 })).sort(
    (a, b) => a.v - b.v,
  )[0]
  if (!worst || worst.v >= SQUERO.repairToThreshold) {
    return { coins: 0, credit: 0, days: 0 }
  }

  const owed = boatDebtDue(state, state.date.season, state.date.year)
  const reserve = profile.cashReserveSeasons * livingCost(state.era) + owed
  const mode: RepairMode = profile.quickRepairs ? 'quick' : 'traditional'

  // §5.8's own two prices, compared before either is paid. The table gives a
  // traditional mend at 1.5 a point and **1 day per 15 points**, and a
  // replacement at a flat cost and **0 days**, so the two cross in coins at
  // condition 62 and the replacement is never worse on days at all. A family
  // that mends a net at 40 pays 48 coins and loses three days to do it; the
  // guide's own answer is a 15-coin net and no time at all.
  //
  // The mend is not therefore *wrong* — above 62 it is genuinely cheaper, and a
  // traditionalist who keeps the original plank is playing §5.7.4 rather than
  // racing it. But a mend that costs a day is a day of not fishing, and the
  // choice has to be made with the day in it rather than without, which is what
  // the `profile.quickRepairs` switch below is for.
  const points = SQUERO.repairToThreshold - worst.v
  const mendQuote = quoteRepair(state.era, mode, worst.c, points, state.reputation.squero)
  const replacePrice = replacePriceFor(state, worst.c)
  const preferReplace =
    worst.v < REPLACE_THRESHOLD ||
    (replacePrice !== null && replacePrice <= mendQuote.coins && mendQuote.days > 0)

  if (preferReplace) {
    if (replacePrice === null) return { coins: 0, credit: 0, days: 0 }
    // `worst.v + 1` as the exclusive bound, because the decision to replace was
    // made above on the two prices and §5.8's own 20 is the floor of what the
    // yard offers rather than the whole of when it is worth taking. Without it
    // the crossing was dead code: the yard refused everything above 20 and the
    // family paid 33 coins and two days for a gear a 15-coin net would have put
    // to 90. The bound is exclusive, so it is one above the condition priced.
    const at = worst.v + 1
    const done = replaceComponent(state, worst.c, reserve, at)
    if (done) return { coins: done.coins, component: worst.c, credit: 0, days: 0 }
    // A new net the yard will not sell on credit is a net the family goes
    // without, and the next visit asks again.
    const lent = replaceOnCredit(state, worst.c, reserve, at)
    if (!lent) return { coins: 0, credit: 0, days: 0 }
    borrowFor(state, lent.credit)
    return { coins: 0, component: worst.c, credit: lent.credit, days: 0 }
  }

  const paid = repair(state, { component: worst.c, points, mode, reserve })
  if (paid) return { coins: paid.coins, component: worst.c, credit: 0, days: paid.days }

  const lent = repairOnCredit(state, { component: worst.c, points, mode, reserve })
  if (!lent) return { coins: 0, credit: 0, days: 0 }
  borrowFor(state, lent.credit)
  return {
    coins: 0,
    component: worst.c,
    credit: lent.credit,
    days: quoteRepair(state.era, mode, worst.c, points, state.reputation.squero).days,
  }
}

/** §5.8's flat replacement price for a component, or null if it has no row. */
function replacePriceFor(state: GameState, component: ComponentId): number | null {
  const cost = (SQUERO.replaceCost as Partial<Record<ComponentId, number>>)[component]
  if (cost === undefined) return null
  return Math.round(cost * eraMultiplier(state.era))
}

/**
 * The yard's answer to a repair it cannot be paid for: a cambiale (§5.8).
 *
 * Written with `writeNote` and not `takeLoan`, because `takeLoan` refuses a
 * loan the family can already afford — right for a bot *deciding* to borrow,
 * wrong for a lender *billing* for work it has already done. Reading the two as
 * one call was a free-net bug: `replaceOnCredit` restores the component first,
 * so a family holding enough for the 15-coin net had `takeLoan` decline, no
 * cambiale written, and the net kept. Measured on a wrecked Era I boat with 40
 * coins: six consecutive visits each put the gear back to 90, charged nothing,
 * and left §5.8's credit line at its full 53.
 *
 * `bill: true`, because §5.8's credit line is unpaid *work* and not a loan. A
 * loan hands the family the money; a bill has already had the money, spent on
 * the boat. Without the flag the yard was paying the customer: every mend taken
 * on credit came with the price of the mend in the pocket, which is where most
 * of the careful household's unspent cash came from.
 */
function borrowFor(state: GameState, coins: number): void {
  writeNote(state, {
    creditor: 'squero',
    amount: coins,
    dueInSeasons: 1,
    interestPerSeason: 0,
    bill: true,
  })
}

/** Worst-first, and the gear first among equals: without it nothing else helps. */
/**
 * §5.15.2's land phase, played.
 *
 * A story or calendar event whose date matches is fired with the bot's
 * choice; otherwise the random draw runs (§5.15.2's 30% of land days) and at
 * most one non-story event fires. The choice is applied through the engine —
 * costs, effects, the once-memory in `eventsFired` — and the record notes it
 * so the harness can see the table is alive.
 */
/**
 * The date-matched half of the land phase: story and calendar events fire
 * when a playable day falls on them, wherever the boat sleeps that night —
 * the festival is the village's, not the boat's.
 */
function runDateEvents(state: GameState, record: DayRecord, bot: BotId): boolean {
  const fired: string[] = []
  for (const event of eligibleEvents(state, 'land')) {
    applyChoice(
      state,
      event,
      pickChoice(event, state, (c) => botPrefers(bot, event.id, c.id)),
      [],
    )
    fired.push(event.id)
  }
  if (fired.length > 0) record.eventFired = fired.join(',')
  return fired.length > 0
}

/**
 * §5.15.2's conditional walk, in the file's own priority order: the first
 * matching entry fires. Like the date events, the choices are the bots' and
 * the engine applies them; the record notes it so the harness can see the
 * walk is alive.
 */
function runConditionalEvents(
  state: GameState,
  record: DayRecord,
  bot: BotId,
  phase: 'land' | 'evening',
): boolean {
  const eligible = eligibleConditionalEvents(state, phase)
  if (eligible.length === 0) return false
  const event = eligible[0]!
  const choice = pickChoice(event, state, (c) => botPrefers(bot, event.id, c.id))
  applyChoice(state, event, choice, [])
  record.eventFired = `${event.id}:${choice.id}`
  return true
}

/**
 * §5.15.2's random draw, on the land day only: "30% chance per land day".
 * At most one non-story event per phase, so a day that fired a festival does
 * not also roll in the pool.
 */
function runRandomEvent(
  state: GameState,
  rng: Rng,
  record: DayRecord,
  bot: BotId,
  firedToday: boolean,
): void {
  if (firedToday) return
  for (const event of randomLandEvents(state, rng)) {
    applyChoice(
      state,
      event,
      pickChoice(event, state, (c) => botPrefers(bot, event.id, c.id)),
      [],
    )
    record.eventFired = `${event.id}:${
      pickChoice(event, state, (c) => botPrefers(bot, event.id, c.id)).id
    }`
    break // §5.15.2: at most 1 non-story event per phase.
  }
}

/**
 * The bots' pick from a fired event's choices.
 *
 * These are character readings of the guide's own lines, not balance: the
 * cautious family goes to the fair and refuses the papers delay, the greedy
 * one works and delays. The default is the table's first choice, so an
 * unmapped event still fires rather than silently never happening.
 */
function botPrefers(bot: BotId, eventId: string, choiceId: string): boolean {
  switch (eventId) {
    case 'e1_sant_apollonia':
      return choiceId === (bot === 'greedy' ? 'work' : 'go_to_the_fair')
    case 'e1_blessing_of_boats':
      return choiceId === (bot === 'greedy' ? 'attend_only' : 'decorate_the_boat')
    case 'e1_signori':
      // The house rents in summer; the +40 is the guide's own line and no
      // character is given a reason to refuse it. The morale cost is the
      // beach hut, and the table prices both staying and going.
      return choiceId === 'rent_the_house'
    case 'e1_capitaneria_papers':
      // The greedy family delays the registration, which is §5.15.5's
      // "inspection risk" — the papers bite the family the harbour already
      // distrusts.
      return choiceId === (bot === 'greedy' ? 'delay' : 'pay_the_registration')
    case 'e1_first_good_catch':
      // The good catch is spent at the osteria — fleet +5 against morale +2
      // is the guide pricing the round, and both characters drink. The
      // default would be celebrate anyway; the case is spelled out because
      // the choice ids are the table's.
      return choiceId === 'celebrate_at_the_osteria'
    case 'e1_mistaken_sail':
      // The confusion is cleared at the osteria (fleet +3 and a land slot);
      // a repaint is a yard day the table does not price here.
      return choiceId === 'clear_it_up_at_the_osteria'
    case 'e1_lost_gear_owner':
      // Returning the gear to Berto buys fleet +5 and `sole_whisperer`; the
      // 4 coins of selling it are the temptation the choice exists to price.
      return choiceId === 'return_it_to_old_berto'
    case 'e1_tonino_leaves':
    case 'e1_tonino_reconcile':
    case 'e1_remo_leaves':
      // Single-choice events: the walk fires them for their side effects.
      return true
    case 'e1_tonino_loan':
      // 20 coins is four fifths of the opening purse, and §14.1's cautious bot
      // pays notes before it spends anything — a family that lends out of the
      // money the cambiali are waiting for makes the loan it was already
      // carrying, and §5.12.5 compounds it. Everyone else lends: the guide
      // prices the gamble at 80% and pays +5 of partnership for taking it.
      return choiceId === (bot === 'cautious' ? 'refuse' : 'lend')
    case 'e1_remo_asks_work':
      // A hand is +2 stamina a sortie and 4 coins a sortie, every sortie, for
      // as long as the era lasts (§6.1's `e1_remo_leaves` in 1956 is the guide's
      // own way out of that, and it is not transcribed). The careful family
      // keeps the 4; the rest take the pool.
      return choiceId === (bot === 'cautious' ? 'not_now' : 'hire_remo')
    default:
      return choiceId === 'arrive'
  }
}

/**
 * §5.14's capitaneria column, distrusted cell: "inspections (lose a day)".
 *
 * The harbour authority boards a boat it has stopped trusting. The draw is a
 * season-level chance thrown once per day the boat would otherwise put to
 * sea, so the cell's cost is a lost sortie — the guide's own unit — and not
 * an abstraction bolted onto the settlement. The draw uses its own derived
 * stream, keyed by the season and indexed by the day, so nothing downstream
 * of the day is touched and a boat the capitaneria trusts draws nothing at
 * all.
 *
 * `sailing` says whether the day was going to be a sortie: an inspection
 * cannot take a day the sea was already taking, and a family ashore by
 * choice is not inspected into a worse one.
 */
function capitaneriaInspection(state: GameState, sailing: boolean): boolean {
  if (state.reputation.capitaneria > REPUTATION.distrustedFloor) return false
  const risk = ECONOMY.capitaneria.inspectionRiskPerSeason
  if (!sailing || !Number.isFinite(risk) || risk <= 0) return false
  if (fleetPressure(state.era) < ECONOMY.capitaneria.minSortiePressure) return false
  // §5.15.5's "inspection risk": the Delay choice of e1_capitaneria_papers
  // is what makes the papers bite for a family the harbour already
  // distrusts. Cleared once a registration is paid.
  if (state.flags.capitaneriaPapersDelayed !== true) return false
  const rng = dayStreams(
    `capitaneria-${state.date.year}-${state.date.season}`,
    state.date.day - 1,
  ).events
  return rng.chance(risk)
}

const WORN_ORDER: ComponentId[] = ['gear', 'hull', 'rigging', 'sails', 'paint', 'engine']

export type { SettlementReport }
export { capitaneriaInspection, isSpoiled, ZONES }
export type { EraId, StoredCrate }
