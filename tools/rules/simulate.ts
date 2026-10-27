/**
 * The simulation harness of §14.2.
 *
 *   npm run sim -- --era=e1 --bot=cautious --runs=10000 --seed=base
 *   npm run sim -- --era=e1 --bot=all --runs=2000   # every bot, one cell each
 *   npm run sim -- --era=e1 --bot=all --families=7 --runs=85   # §14.4 spread
 *   npm run sim -- --campaign --bot=traditionalist --runs=2000
 *   npm run sim -- --sea                      # the sortie table of §5.12.5
 *   npm run sim -- --csv=out.csv --era=e1      # one row per run, to a file
 *
 * Output is a CSV row per run and a summary table of means, percentiles and
 * pass/fail against `balance.targets`, which is the only place a target is
 * written down. §14.4 hangs the balance off this: change a number in
 * `balance.json`, run the suite, compare the summary with the last one.
 *
 * Two modes, because §14.3 measures two different things. `--sea` plays single
 * sorties out of a fresh state and answers "is a sortie the right length".
 * `--campaign` (the default) plays a family through the years and answers the
 * economy questions, which are the ones the milestone exit criteria name.
 *
 * One seed base is one reading, and §14.4 asks for 10,000 of them. `--families=N`
 * runs the whole sweep N times over N seed bases and adds a §14.4 block under
 * the verdicts: the range each target reads across families, how many families
 * hold the band on their own, and how far the worst one sits outside it. It is
 * the report that says a band holds everywhere rather than on average, which is
 * the difference between a target and a variance.
 *
 * Nothing here is written back into the rules. The harness reads `balance.json`
 * through `src/core` and never the other way round, so a target can never
 * quietly become a rule.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { BALANCE } from '../../src/core/balance.js'
import { createStreams, dayIndex, dayStreams } from '../../src/core/rng.js'
import { beginDay, seaStep, type SeaStreams } from '../../src/core/sea/sortie.js'
import { defaultPolicy } from '../../src/core/sea/policy.js'
import { BOT_IDS, PROFILES, type BotId } from '../../src/core/campaign/bots.js'
import {
  ERA2,
  ERA_ORDER,
  REPUTATION,
  eraEndYear,
  eraStartYear,
  totalHi,
} from '../../src/core/balance.js'
import { playCampaign, type CampaignResult } from '../../src/core/campaign/campaign.js'
import {
  ERA_LABELS,
  ERA_TARGETS,
  familySpread,
  bandText,
  judgeSortieLength,
  outOfScopeSorties,
  rate,
  relativeCashGap,
  inBand,
  type FamilySpread,
  type SortieLengthBand,
} from './targets.js'
import type { Action, EraId, GameState, Season, ZoneId } from '../../src/core/types.js'

// ---------------------------------------------------------------------------
// Arguments
//
// `--era=e1` and `--bot=pro` as well as `--era e1`. The guide writes the first
// form, so it is the one that has to work, but accepting the second costs one
// line and saves a lot of confusion in a terminal.
// ---------------------------------------------------------------------------

function flag(name: string): string | undefined {
  for (let i = 2; i < process.argv.length; i++) {
    const a = process.argv[i]!
    if (a === `--${name}`) return process.argv[i + 1]
    if (a.startsWith(`--${name}=`)) return a.slice(name.length + 3)
  }
  return undefined
}
const on = (name: string): boolean => process.argv.includes(`--${name}`)

const RUNS = Math.max(1, Number(flag('runs') ?? flag('seeds') ?? 200))
const SEED_BASE = flag('seed') ?? 'base'
const ERA = (flag('era') ?? 'e1') as EraId
// §6: `--era=e2` used to be a label - it set the seed, the cell heading and
// nothing else, because `playCampaign` wrote `era: 'e1'` into the state it
// built. It now names the era a campaign *ends* in: e1 is Era I alone, e2 is
// Era I played out and handed over into Era II, e3 adds Era III. That is what
// the flag reads as and it is now the only reading that means anything.
// `--eras=e1,e2` says the same thing explicitly and is the form to use when
// the list is not a prefix of `balance.json`'s `eras.order`.
const ERA_CHAIN: EraId[] = (() => {
  const explicit = flag('eras')
  if (explicit)
    return explicit
      .split(',')
      .map((e) => e.trim())
      .filter(Boolean) as EraId[]
  // **Era IV is the one exception, and it is measured rather than preferred.**
  // The chain to e4 is a 41-year campaign in which every bot ends insolvent:
  // measured over 15 runs a bot, cash at 1989 is 0-44 coins with 39-86
  // seizures, and days at sea fall from 111-192 in 1951-66 to 5-75 in 1983-89. A
  // family that cannot fund a sortie never reaches a dredge, so an Era IV row
  // read off the chain measures a family that stayed ashore - at 30 runs a cell
  // greedy earned 281 coins in Era IV and collapsed nothing in 0% of its runs,
  // which is a band failing for a reason that has nothing to do with §5.19. Era
  // IV's three rows need no history: §5.19.1 makes the conversion *mandatory at
  // the start of Era IV*, so the era supplies its own starting condition. So
  // `--era=e4` plays Era IV alone, and `--eras=e1,e2,e3,e4` still plays the chain
  // for anyone who wants to read the 41-year shape.
  if (ERA === 'e4') return [ERA]
  const at = ERA_ORDER.indexOf(ERA)
  return at < 0 ? [ERA] : ERA_ORDER.slice(0, at + 1)
})()
const BOT_FLAG = flag('bot') ?? 'cautious'
// §14.4 reads a band over 10,000 seeds, and one seed base is not that. A
// campaign is 36 seasons of dice, so a 200-run cell has a sampling error of a
// few points on any rate, and a target can sit inside its band on one seed base
// and outside it on the next. `--families=N` measures the same target over N
// seed bases instead, so the harness reports a range and the number of families
// that hold the band on their own rather than one pooled reading that is really
// a reading of the family.
//
// The default is 1, and it is `SEED_BASE` itself rather than a derived name, so
// every measurement this project has already taken is unchanged by the flag
// existing: `--seed=base` runs the seeds it has always run. The parse is
// `|| 1` rather than `?? 1` on purpose: `--families=nope` is a typo, and NaN
// would make `Array.from({length: NaN})` an empty list — a sweep that printed a
// header and no rows instead of the one family it meant to run.
const FAMILIES = Math.max(1, Math.floor(Number(flag('families')) || 1))
const FAMILY_SEEDS: string[] =
  FAMILIES <= 1
    ? [SEED_BASE]
    : Array.from({ length: FAMILIES }, (_, f) => (f === 0 ? SEED_BASE : `${SEED_BASE}-f${f}`))
// §6's chapter-years, as a span, because that is what a run of an era occupies
// now: three chapter-years of Era I is 1948-1956, not 1948-1950. The heading
// used to say "3 years a era" and that sentence is what the last bug hid in.
const CHAPTER_YEARS = 3
const SPAN = (() => {
  const first = ERA_CHAIN[0] ?? ERA
  const last = ERA_CHAIN[ERA_CHAIN.length - 1] ?? ERA
  const from = eraStartYear(first)
  const to = eraEndYear(last, CHAPTER_YEARS)
  return from === to ? `${from}` : `${from}-${to}`
})()
const CAMPAIGN = !on('sea') || on('campaign')
const CSV_PATH = flag('csv')
const ONLY_SEASON = flag('season') as Season | undefined
const ONLY_ZONE = flag('zone') as ZoneId | undefined
const AS_JSON = on('json')
// §5.16's engine is the design's own answer to the far ground, and until this
// flag existed nothing could measure it: `makeState` hardcoded `hasEngine:
// false` and `fuel: 0`, so every sea cell was a sail-only boat. `--engine`
// fits the engine and fuels it generously, because the question here is what
// the hull can do, not whether the family can afford the diesel.
const WITH_ENGINE = on('engine')

const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter']
const ZONES_FISHING: ZoneId[] = ['sotto_costa', 'mezzo', 'largo']
const CREW = ['bepi', 'nina'] as const

// `--bot=all` is not a bot, it is a request for every cell, and it exists
// because §14.3's third target compares two of them: "Final cash difference
// cautious vs greedy < 25%". A target that no single invocation can judge is a
// target nobody is reading, and the harness was quietly printing
// "needs --bot=cautious and --bot=greedy" in place of a verdict forever.
if (BOT_FLAG !== 'all' && !BOT_IDS.includes(BOT_FLAG as BotId)) {
  console.error(`sim: --bot must be one of ${[...BOT_IDS, 'all'].join(', ')}; got "${BOT_FLAG}"`)
  process.exit(2)
}
const BOTS: BotId[] = BOT_FLAG === 'all' ? [...BOT_IDS] : [BOT_FLAG as BotId]
// Sea mode has no policy: a sortie is played by `defaultPolicy` and the bot only
// labels the run, so `all` has nothing to expand there.
const BOT = BOTS[0]!

// ---------------------------------------------------------------------------
// One run
// ---------------------------------------------------------------------------

/** What a single run is measured on, whatever mode produced it. */
interface RunRow {
  seed: string
  bot: BotId
  /**
   * The seed base this run was drawn from, which is what the §14.3 spread reads.
   *
   * It is the seed with the run index and the bot taken off, so a family can be
   * re-run on its own (`--seed=<family> --families=1`) and the whole family is
   * one string rather than a convention the reader has to reverse-engineer from
   * a seed column.
   */
  family: string
  era: EraId
  blocks: number
  hauls: number
  crates: number
  gross: number
  sold: number
  stranded: number
  sunk: number
  storms: number
  finalCash: number
  paidAllNotes: boolean
  paidAllNotesEver: boolean
  sinkings: number
  bankSeized: number
  bankCoastal: number
  bankPelagic: number
  bankOffshore: number
  /** §5.7.4 total HI, 0-100, at the end of the campaign. */
  hiTotal: number
  /** The hull's own HI, which is 0.45 of the total and the thing a refloat takes. */
  hiHull: number
  /**
   * §5.7.1's six conditions at era end. All five hull-side components, because
   * the interesting question is never one number: it is which part of the boat
   * the yard spent the season on, and a single "condition" column would hide
   * exactly the thing worth seeing.
   */
  condHull: number
  condRigging: number
  condSails: number
  condPaint: number
  condGear: number
  /** §5.16: did the family fit the engine, and what did it cost in days. */
  hasEngine: number
  engineDays: number
  /** §5.16's loan, on the households that took it: what is left on the note. */
  engineLoanPaidOut: number
  engineLoanTaken: number
  /** Seasons the engine campaign spent with a strike on the book. */
  lateSeasons: number
  /** The water this row fished. Empty in campaign mode, where it is many. */
  zone: ZoneId | ''
  /** §5.13.4: eras crossed, and what the fleet's opinion was afterwards. */
  handovers: number
  knowledgePassed: number
  fleetRep: number
  prejudiceSeasons: number
  /**
   * §5.19.4: did any bed fall below its collapse line during the era?
   *
   * "At least one bed collapsed" is a claim about the era, not about the end
   * of it, and §6.4's `p4_dont_kill_the_beds` asks the other question — none
   * down *at the end of 1989* — so the two cannot share a counter. Read from
   * the flag the settlement sets, not from the era-end biomass: a bed that went
   * under in 1986 and came back has answered §14.3 and failed the promise.
   */
  bedEverCollapsed: boolean
  /** §5.19.3 hauls answered with the strict sieve, so a row cannot claim a policy it did not use. */
  strictSievedHauls: number
  /**
   * §5.19's income for the era, in coins.
   *
   * The era's own years, not the campaign's: `--era=e4` is a cold start and a
   * chained sweep would count three eras of trawling against a row about
   * dredging, which is the same mistake as reading Era III's bank health off a
   * campaign that never sailed a bed.
   */
  eraIncome: number
  /**
   * Seasons §5.5.3's practice was in force, per era.
   *
   * §14.3's Era III row is "offshore bank health at era end, with the §5.5.3
   * practice active ≥ 4 seasons", and that is a claim about a whole era. A
   * campaign plays e1→e2→e3 and the fleet is watching in all three, so a
   * whole-run total would be a number about the campaign rather than about the
   * era the row is written for.
   */
  practiceSeasons: Record<string, number>
  /**
   * §5.14: how far the fleet's opinion actually travelled, and whether it ever
   * reached the two thresholds the guide gives it.
   *
   * `fleetRep` alone cannot answer whether §6.2's cap or §5.5.3's practice are
   * live rules, because both read the number and a number that never leaves 50
   * satisfies them vacuously. These two are the evidence.
   */
  fleetRepMax: number
  fleetRepMin: number
  /** Seasons that ended at or above §6.2's cap — the ones the cap bit. */
  seasonsAtCap: number
  /** Seasons at or below §5.14's distrusted floor of 30. */
  seasonsDistrusted: number
  /**
   * §5.14's pescheria column, measured on the same per-season series as the
   * fleet's: a final value alone cannot say whether the counter's opinion ever
   * reached the thresholds that price the advance and the −5% shave.
   */
  pescheriaRep: number
  pescheriaRepMax: number
  pescheriaRepMin: number
  /** Seasons at or above the respected floor — the "advance limit 60" cell. */
  seasonsPescheriaRespected: number
  /** Seasons at or below the distrusted floor — no advance, −5% price. */
  seasonsPescheriaDistrusted: number
  /**
   * §5.14's village column, on the same per-season series: the piazza's
   * opinion prices the trattoria's orders (rep ≥ 40) and the quay premium.
   */
  villageRep: number
  villageRepMax: number
  villageRepMin: number
  /** Seasons at or above the trattoria's §5.6.5 gate of 40. */
  seasonsVillageTrattoria: number
  /** Seasons at or below the distrusted floor — quay ×1.1 instead of ×1.25. */
  seasonsVillageDistrusted: number
  /**
   * §5.14's capitaneria and hoteliers columns, on the same per-season
   * series: the harbour's inspections bite at ≤30, the hotels' book is
   * latent until §5.18's contracts exist.
   */
  capitaneriaRep: number
  capitaneriaMin: number
  capitaneriaInspections: number
  hoteliersRep: number
  hoteliersMin: number
  hoteliersMissed: number
  /**
   * §6.2's `p2_respect`, as the run ended it.
   *
   * The promise was unreachable for as long as the fleet's opinion sat at
   * 50.00, so there was nothing to report. `prejudiceSeasons` says the cap
   * bit; this says whether the family ever worked their way out from under it,
   * which is the sentence the guide writes the promise as.
   */
  promiseKept: boolean
  aborted: string
}

function emptyRow(seed: string, bot: BotId, family = SEED_BASE): RunRow {
  return {
    seed,
    family,
    bot,
    era: ERA,
    blocks: 0,
    hauls: 0,
    crates: 0,
    gross: 0,
    sold: 0,
    stranded: 0,
    sunk: 0,
    storms: 0,
    finalCash: 0,
    paidAllNotes: false,
    paidAllNotesEver: false,
    sinkings: 0,
    bankSeized: 0,
    bankCoastal: 0,
    bankPelagic: 0,
    bankOffshore: 0,
    hiTotal: 0,
    hiHull: 0,
    condHull: 0,
    condRigging: 0,
    condSails: 0,
    condPaint: 0,
    condGear: 0,
    hasEngine: 0,
    engineDays: 0,
    engineLoanPaidOut: 0,
    engineLoanTaken: 0,
    lateSeasons: 0,
    zone: '',
    handovers: 0,
    knowledgePassed: 0,
    fleetRep: 0,
    prejudiceSeasons: 0,
    practiceSeasons: {},
    bedEverCollapsed: false,
    strictSievedHauls: 0,
    eraIncome: 0,
    fleetRepMax: 0,
    fleetRepMin: 100,
    seasonsAtCap: 0,
    seasonsDistrusted: 0,
    pescheriaRep: 0,
    pescheriaRepMax: 0,
    pescheriaRepMin: 100,
    seasonsPescheriaRespected: 0,
    seasonsPescheriaDistrusted: 0,
    villageRep: 0,
    villageRepMax: 0,
    villageRepMin: 100,
    seasonsVillageTrattoria: 0,
    seasonsVillageDistrusted: 0,
    capitaneriaRep: 0,
    capitaneriaMin: 100,
    capitaneriaInspections: 0,
    hoteliersRep: 0,
    hoteliersMin: 100,
    hoteliersMissed: 0,
    promiseKept: false,
    aborted: '',
  }
}

// ---------------------------------------------------------------------------
// Campaign mode
//
// §14.3's economy targets are all statements about a run of years, so this is
// the mode the milestone exit criteria are written against.
// ---------------------------------------------------------------------------

function campaignRun(bot: BotId, i: number, family = SEED_BASE): RunRow {
  const seed = `${family}-${ERA_CHAIN.join('-')}-${bot}-${i}`
  const r: CampaignResult = playCampaign(
    { seed, bot, years: CHAPTER_YEARS, eras: ERA_CHAIN },
    PROFILES[bot],
  )
  const row = emptyRow(seed, bot, family)
  for (const d of r.days) {
    if (!d.sailed) continue
    row.blocks += d.blocks
    row.hauls += d.hauls
    row.crates += d.crates
    row.gross += d.grossCoins
    row.sold += d.soldCoins
    row.storms += d.storms
    if (d.endedAt === 'stranded') row.stranded += 1
    if (d.endedAt === 'sunk') row.sunk += 1
  }
  row.finalCash = r.finalCash
  row.paidAllNotes = r.paidAllNotes
  row.paidAllNotesEver = r.paidAllNotesEver
  row.sinkings = r.sinkings
  row.bankSeized = r.bankSeized
  row.bankCoastal = r.finalBank.coastal ?? 0
  row.bankPelagic = r.finalBank.pelagic ?? 0
  row.bankOffshore = r.finalBank.offshore ?? 0
  // §6.2: did the engine get bought, and what did §5.16's days cost. The read
  // is the *final* state, not the era's opening record — the engine is fitted
  // in Era II's first spring, so an opening record is a photograph of a boat
  // that did not have one yet and reports 0% for a fleet that all bought one.
  const last = r.eras[r.eras.length - 1]
  row.hasEngine = r.finalHasEngine ? 1 : 0
  row.engineDays = r.installDaysLost
  // §5.16's loan is the one note with a term longer than the era, so what is
  // left on it at the end is the only honest read of whether Era II is
  // affordable. Averaged over the households that signed, not over all of
  // them: the ones that declined have nothing on the book and would drag the
  // figure to zero.
  const borrowed = r.purchases.find((p) => p.loanId !== undefined)
  row.engineLoanTaken = borrowed ? borrowed.loanAmount : 0
  row.engineLoanPaidOut = borrowed
    ? borrowed.loanAmount - Math.max(0, r.finalEngineLoan ?? borrowed.loanAmount)
    : 0
  row.lateSeasons = r.seasons.filter((s) => s.settlement.overdueNotes > 0).length
  row.handovers = r.handovers.length
  row.knowledgePassed = r.handovers.reduce((sum, h) => sum + h.knowledgePassed.length, 0)
  row.fleetRep = last?.fleetRep ?? 0
  row.prejudiceSeasons = r.prejudiceSeasons
  row.practiceSeasons = { ...r.seasonsPracticeActive }
  row.bedEverCollapsed = r.bedsEverCollapsed
  row.strictSievedHauls = r.strictSievedHauls
  // The era being judged, from its own calendar: Era IV opens 1983, so a sweep
  // that reached it by way of three others would otherwise count 41 years.
  const judged = ERA_CHAIN[ERA_CHAIN.length - 1] ?? 'e1'
  row.eraIncome = r.seasons
    .filter((x) => x.year >= eraStartYear(judged))
    .reduce((a, x) => a + x.earnedCoins, 0)
  {
    const reps = r.seasons.map((s) => s.settlement.fleetRepAfter)
    row.fleetRepMax = reps.length > 0 ? Math.max(...reps) : 0
    row.fleetRepMin = reps.length > 0 ? Math.min(...reps) : 50
    row.seasonsAtCap = reps.filter((v) => v >= ERA2.prejudice.fleetRepCap).length
    row.seasonsDistrusted = reps.filter((v) => v <= REPUTATION.distrustedFloor).length
    row.promiseKept = r.promises[ERA2.prejudice.promise] === 'kept'
  }
  {
    const reps = r.seasons.map((s) => s.settlement.pescheriaRepAfter)
    row.pescheriaRep = reps.length > 0 ? reps[reps.length - 1]! : 0
    row.pescheriaRepMax = reps.length > 0 ? Math.max(...reps) : 0
    row.pescheriaRepMin = reps.length > 0 ? Math.min(...reps) : 50
    row.seasonsPescheriaRespected = reps.filter((v) => v >= REPUTATION.respectedFloor).length
    row.seasonsPescheriaDistrusted = reps.filter((v) => v <= REPUTATION.distrustedFloor).length
  }
  {
    const reps = r.seasons.map((s) => s.settlement.villageRepAfter)
    row.villageRep = reps.length > 0 ? reps[reps.length - 1]! : 0
    row.villageRepMax = reps.length > 0 ? Math.max(...reps) : 0
    row.villageRepMin = reps.length > 0 ? Math.min(...reps) : 50
    row.seasonsVillageTrattoria = reps.filter((v) => v >= 40).length
    row.seasonsVillageDistrusted = reps.filter((v) => v <= REPUTATION.distrustedFloor).length
  }
  {
    const reps = r.seasons.map((s) => s.settlement.capitaneriaRepAfter)
    row.capitaneriaRep = reps.length > 0 ? reps[reps.length - 1]! : 0
    row.capitaneriaMin = reps.length > 0 ? Math.min(...reps) : 100
    row.capitaneriaInspections = r.seasons.reduce(
      (sum, s) => sum + (s.settlement.capitaneria?.count ?? 0),
      0,
    )
  }
  {
    const reps = r.seasons.map((s) => s.settlement.hoteliersRepAfter)
    row.hoteliersRep = reps.length > 0 ? reps[reps.length - 1]! : 0
    row.hoteliersMin = reps.length > 0 ? Math.min(...reps) : 100
    row.hoteliersMissed = r.seasons.reduce(
      (sum, s) => sum + (s.settlement.hoteliers?.count ?? 0),
      0,
    )
  }
  row.hiTotal = totalHi(r.finalHi)
  row.hiHull = r.finalHi.hull
  row.condHull = r.finalCondition.hull
  row.condRigging = r.finalCondition.rigging
  row.condSails = r.finalCondition.sails
  row.condPaint = r.finalCondition.paint
  row.condGear = r.finalCondition.gear
  row.aborted = r.aborted ?? ''
  return row
}

// ---------------------------------------------------------------------------
// Sea mode
//
// A sortie from a fresh state, which is the only way to ask about §5.3.5's
// "8 blocks, 2-4 hauls" without a household's debts folded in.
// ---------------------------------------------------------------------------

function makeState(seed: string, year: number, season: Season, day: number): GameState {
  return {
    version: 1,
    seed,
    era: ERA,
    date: { year, season, day },
    phase: 'dawn',
    cash: 40,
    notes: [],
    boat: {
      condition: { hull: 100, rigging: 100, sails: 100, paint: 100, gear: 100, engine: 100 },
      hi: { hull: 100, rigging: 100, sails: 100, paint: 100 },
      hold: 10,
      hasEngine: WITH_ENGINE,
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
    recognition: 20,
    family: { morale: 60, heir: { id: 'nina', seaCall: 0, shoreCall: 0 }, crew: [...CREW] },
    reputation: {
      fleet: 50,
      squero: 50,
      pescheria: 50,
      village: 50,
      capitaneria: 50,
      hoteliers: 50,
    },
    banks: { coastal: 85, pelagic: 80, offshore: 85 },
    knowledge: { owner: [], taughtToHeir: [] },
    contracts: [],
    catchStore: [],
    flags: {},
    promises: {},
    log: [],
    scars: [],
    workshopLog: [],
    landLog: [],
    rng: createStreams(seed, dayIndex(year, season, day)),
  }
}

function seaRun(zone: ZoneId, season: Season, i: number): RunRow {
  const seed = `${SEED_BASE}-${ERA}-${zone}-${season}-${i}`
  const year = 1948 + (i % 8)
  const day = (i % 6) + 1
  const row = emptyRow(seed, BOT)
  row.zone = zone
  const state = makeState(seed, year, season, day)
  const streams = dayStreams(seed, dayIndex(year, season, day)) as SeaStreams
  const { context } = beginDay(state, streams)
  const input = { state, streams, context }

  const prep: Action = {
    type: 'PREP_SORTIE',
    zone,
    crew: [...CREW],
    paired: false,
    provisions: 'standard',
    // Far enough to finish the run home in the worst wind §5.3.3 allows.
    fuel: WITH_ENGINE ? ZONES_FISHING[ZONES_FISHING.length - 1]!.length * 4 : 0,
  }
  const emitted = [...seaStep(input, prep).emitted]
  row.hauls += 1

  for (let step = 0; step < 40; step++) {
    const sortie = state.sortie
    if (!sortie) break
    if (sortie.phase === 'arrived' || sortie.phase === 'sunk' || sortie.phase === 'stranded') break
    const action = defaultPolicy(state, context)
    if (!action) break
    emitted.push(...seaStep(input, action).emitted)
  }

  const phase = state.sortie?.phase
  if (phase === 'stranded') row.stranded = 1
  if (phase === 'sunk') row.sunk = 1
  row.blocks = state.sortie?.block ?? 0
  row.hauls = emitted.filter((e) => e.type === 'HAUL_DRAWN').length
  row.storms = emitted.filter((e) => e.type === 'STORM').length
  row.crates = state.catchStore.length
  // §5.12.5's sortie gross: the landed catch at base value, before the market.
  row.gross = state.catchStore.reduce((sum, c) => sum + c.value, 0)
  row.finalCash = state.cash
  // A sortie from a fresh state has all of its history: there is no campaign
  // behind it, so the era-end HI question does not apply and the columns would
  // read 100 forever if they were left to.
  row.hiTotal = totalHi(state.boat.hi)
  row.hasEngine = state.boat.hasEngine ? 1 : 0
  row.hiHull = state.boat.hi.hull
  row.condHull = state.boat.condition.hull
  row.condRigging = state.boat.condition.rigging
  row.condSails = state.boat.condition.sails
  row.condPaint = state.boat.condition.paint
  row.condGear = state.boat.condition.gear
  return row
}

// ---------------------------------------------------------------------------
// Sweep
// ---------------------------------------------------------------------------

interface Cell {
  label: string
  rows: RunRow[]
}

function sweep(): Cell[] {
  if (CAMPAIGN) {
    return BOTS.map((bot) => ({
      label: `${ERA_CHAIN.join('→')} ${bot} ${SPAN}`,
      rows: FAMILY_SEEDS.flatMap((family) => range(RUNS, (i) => campaignRun(bot, i, family))),
    }))
  }
  const seasons = ONLY_SEASON ? [ONLY_SEASON] : SEASONS
  const zones = ONLY_ZONE ? [ONLY_ZONE] : ZONES_FISHING
  return seasons.flatMap((season) =>
    zones.map((zone) => ({
      label: `${season} ${zone}${WITH_ENGINE ? ' +engine' : ''}`,
      rows: range(RUNS, (i) => seaRun(zone, season, i)),
    })),
  )
}

function range(n: number, f: (i: number) => RunRow): RunRow[] {
  const out: RunRow[] = []
  for (let i = 0; i < n; i++) out.push(f(i))
  return out
}

// ---------------------------------------------------------------------------
// Statistics
// ---------------------------------------------------------------------------

const mean = (xs: number[]): number =>
  xs.length === 0 ? 0 : xs.reduce((a, b) => a + b, 0) / xs.length

function percentile(xs: number[], p: number): number {
  if (xs.length === 0) return 0
  const sorted = [...xs].sort((a, b) => a - b)
  const i = (sorted.length - 1) * p
  const lo = Math.floor(i)
  const hi = Math.ceil(i)
  return lo === hi ? sorted[lo]! : sorted[lo]! + (sorted[hi]! - sorted[lo]!) * (i - lo)
}

// ---------------------------------------------------------------------------
// Targets (§14.3, read from balance.json)
//
// A target that is not in balance.json does not exist. The harness is the only
// thing that reads `targets`, and it only ever reports: nothing in `src/core`
// knows a target exists.
// ---------------------------------------------------------------------------

interface Verdict {
  name: string
  measured: number
  text: string
  pass: boolean
  /** True when the target is not reachable yet, so a fail is a gap not a bug. */
  pending?: boolean
  /**
   * The same target read once per seed family, when the sweep ran more than
   * one. Absent otherwise: one family is not a spread, and printing a range
   * whose two ends are the same number would dress a single reading up as
   * evidence it is not.
   */
  spread?: FamilySpread
  /**
   * What the reading is counted in, so the spread prints the same unit the
   * verdict did. A range of percentages beside a band of health is how a table
   * stops being readable.
   *
   * `ratio` prints as a percentage for the same reason `rate` does — 1.12 is
   * 112% and the band is 108-118% — and is a separate case only because a ratio
   * is allowed to sit above 1 where a rate is not.
   */
  unit?: 'rate' | 'points' | 'health' | 'ratio'
}

const P = (v: number): string => `${(v * 100).toFixed(1)}%`

/** A band as `balance.targets` writes it: either edge may be absent. */
interface Band {
  min?: number
  max?: number
}

/** §14.3's targets, expressed as checks over a set of runs. */
function judge(cells: Cell[]): Verdict[] {
  const t = BALANCE.targets as unknown as {
    sortieLength: SortieLengthBand
    era1: {
      cautiousPaysAllNotes: { min: number; max: number }
      greedySinksAtLeastOnce: { min: number; max: number }
      greedyEarnsMore: { min: number }
      cautiousRetainsMore: { min: number }
      hiRetentionCautious: { min: number }
      hiRetentionGreedy: { max: number }
      cashGapCautiousVsGreedy: { max: number }
      traditionalistHiVsGreedyHi: { min: number }
    }
    era2: { cautiousRepaysEngineLoan: { min: number; max: number } }
    era3: { offshoreBankDefaultFleet: Band; offshoreBankWithPractice: { min: number } }
    era4: {
      greedyCollapsesBed: { min: number }
      cautiousStrictSieveCollapsesBed: { max: number }
      cautiousIncomeVsGreedy: { min: number; max: number }
    }
  }
  const out: Verdict[] = []

  // "All · Sortie length 5–8 blocks, 2–4 hauls". A sortie-length target is a
  // statement about one sortie, so it is only meaningful in sea mode: in a
  // campaign row `blocks` is three years of them. Applying it there would print
  // a confident FAIL against a number that is not the thing being measured.
  if (!CAMPAIGN) {
    const perRun = cells.flatMap((c) => c.rows)
    // §14.3's "All · Sortie length 5-8 blocks, 2-4 hauls", and M1's exit
    // criterion. It used to be reported with `pass: true` written into the
    // verdict: the measurement was printed and the answer was a constant, so
    // the one milestone gate this project can actually check was
    // unfalsifiable. `judgeSortieLength` computes it, in a module that can be
    // tested, and reads the required share out of `balance.json` because the
    // guide does not give one.
    for (const v of judgeSortieLength(perRun, t.sortieLength)) {
      out.push({
        name: v.name,
        measured: v.measured,
        text: `${v.text} · §14.3: ${t.sortieLength.blocksMin}-${t.sortieLength.blocksMax} blocks, ${t.sortieLength.haulsMin}-${t.sortieLength.haulsMax} hauls`,
        pass: v.pass,
      })
    }
    // The water the band does not claim to describe, measured and printed.
    // `sotto_costa` is the only place 5-8 blocks and 2-4 hauls is what a
    // sortie *is*; `mezzo` averages 0.70 hauls and `largo` 0.00 because
    // §5.3.3 charges the crossing in blocks and a day is eight of them. Those
    // are not failing this target, they are a different shape, and saying so
    // is the whole difference between a scoped target and a quietly narrowed
    // one.
    for (const v of outOfScopeSorties(perRun, t.sortieLength)) {
      out.push({
        name: v.name,
        measured: v.measured,
        text: `${v.text} · out of scope: ${t.sortieLength.scope.join(', ')} is where §14.3's band is measured`,
        pass: true,
        pending: true,
      })
    }
  }

  // §14.3's era economy targets. Each names the bot it is about, and one of
  // them names two, so a sweep is judged on whatever cells it actually has and
  // says plainly which it could not reach. A target silently skipped is worse
  // than a target that fails: the reader assumes it was checked.
  //
  // The era is the last one the sweep reached, because every one of these rows
  // is about the state of a household at the *end* of an era. An `--era=e2`
  // sweep ends in Era II and can say nothing about Era I's targets, and used to
  // print an empty verdict list rather than saying so.
  const judgedEra = ERA_CHAIN[ERA_CHAIN.length - 1] ?? 'e1'
  const label = ERA_LABELS[judgedEra] ?? judgedEra
  const specs = CAMPAIGN ? ERA_TARGETS[judgedEra] : undefined
  if (specs) {
    const cellsByBot = new Map(
      BOT_IDS.map(
        (bot) => [bot, cells.find((c) => c.rows.length > 0 && c.rows[0]!.bot === bot)] as const,
      ),
    )
    const rowsOf = (bot: string, family?: string): RunRow[] | undefined => {
      const cell = cellsByBot.get(bot as BotId)
      if (!cell || cell.rows.length === 0) return undefined
      const rows = family === undefined ? cell.rows : cell.rows.filter((r) => r.family === family)
      return rows.length > 0 ? rows : undefined
    }
    const meanOf = (
      pick: (bot: string) => RunRow[] | undefined,
      bot: string,
      field: 'finalCash' | 'hiTotal' | 'sold',
    ) => {
      const rows = pick(bot)
      return rows ? mean(rows.map((r) => r[field])) : undefined
    }

    // How each of §14.3's three Era I targets is read off the cells. The key is
    // `ERA1_TARGETS`, so a target added to balance.json without a measurement
    // here is a test failure rather than a number nobody ever looks at.
    //
    // Every measurement takes a *picker* rather than a row list, because the
    // same four functions have to answer two questions: what does the target
    // read over the whole sweep (the pooled reading, the one §14.3 asks for),
    // and what does it read on one seed family (the spread). Passing rows in
    // would have meant writing each measurement twice, and the two copies would
    // have drifted, which is the failure this file keeps paying for.
    type Pick = (bot: string) => RunRow[] | undefined
    const pooled: Pick = (bot) => rowsOf(bot)
    /**
     * Every bot a target names, in one list: the Era III rows are about the sea
     * rather than about one policy, so they pool every cell the sweep has.
     *
     * Deduped, because the two Era III rows name the same five bots between
     * them and pooling the union with a repeat in it would count every run
     * twice — which shows up as a run count twice the number of runs.
     */
    const everyBot = [...new Set(specs.flatMap((s) => s.bots))]
    const allBots = (pick: Pick): RunRow[] => everyBot.flatMap((b) => pick(b) ?? [])
    // §5.5.3's practice, as the campaign counted it: the gate (fleet respect at
    // 70 and the season's release share at 0.7), not the behaviour alone.
    const withPractice = (rows: RunRow[], want: boolean): RunRow[] =>
      rows.filter((r) => (r.practiceSeasons[judgedEra] ?? 0) >= 4 === want)
    const health = (rows: RunRow[]): number => mean(rows.map((r) => r.bankOffshore))
    const measure: Record<
      string,
      { value: (pick: Pick) => number; text: (v: number, pick: Pick) => string; band: Band }
    > = {
      cautiousPaysAllNotes: {
        value: (pick) => rate(pick('cautious') ?? [], (r) => r.paidAllNotes),
        text: P,
        band: t.era1.cautiousPaysAllNotes,
      },
      greedySinksAtLeastOnce: {
        value: (pick) => rate(pick('greedy') ?? [], (r) => r.sinkings > 0),
        text: P,
        band: t.era1.greedySinksAtLeastOnce,
      },
      cashGapCautiousVsGreedy: {
        value: (pick) => {
          const a = meanOf(pick, 'cautious', 'finalCash')
          const b = meanOf(pick, 'greedy', 'finalCash')
          return a === undefined || b === undefined ? 0 : relativeCashGap(a, b)
        },
        text: (v, pick) => {
          const a = meanOf(pick, 'cautious', 'finalCash')
          const b = meanOf(pick, 'greedy', 'finalCash')
          return a === undefined || b === undefined
            ? P(v)
            : `${P(v)} (${a.toFixed(1)} cautious vs ${b.toFixed(1)} greedy)`
        },
        band: t.era1.cashGapCautiousVsGreedy,
      },
      greedyEarnsMore: {
        value: (pick) => {
          const cautious = meanOf(pick, 'cautious', 'sold')
          const greedy = meanOf(pick, 'greedy', 'sold')
          return cautious === undefined || greedy === undefined || cautious <= 0
            ? 0
            : greedy / cautious
        },
        text: (v, pick) => {
          const cautious = meanOf(pick, 'cautious', 'sold')
          const greedy = meanOf(pick, 'greedy', 'sold')
          return cautious === undefined || greedy === undefined
            ? v.toFixed(2)
            : `${v.toFixed(2)}x (${greedy.toFixed(0)} greedy vs ${cautious.toFixed(0)} cautious sold)`
        },
        band: t.era1.greedyEarnsMore,
      },
      cautiousRetainsMore: {
        value: (pick) => {
          const cautious = meanOf(pick, 'cautious', 'finalCash')
          const greedy = meanOf(pick, 'greedy', 'finalCash')
          return cautious === undefined || greedy === undefined || greedy <= 0
            ? 0
            : cautious / greedy
        },
        text: (v, pick) => {
          const cautious = meanOf(pick, 'cautious', 'finalCash')
          const greedy = meanOf(pick, 'greedy', 'finalCash')
          return cautious === undefined || greedy === undefined
            ? v.toFixed(2)
            : `${v.toFixed(2)}x (${cautious.toFixed(1)} cautious vs ${greedy.toFixed(1)} greedy final cash)`
        },
        band: t.era1.cautiousRetainsMore,
      },
      hiRetentionCautious: {
        value: (pick) => {
          const hi = meanOf(pick, 'cautious', 'hiTotal')
          return hi === undefined ? 0 : hi / 100
        },
        text: (v, pick) => {
          const hi = meanOf(pick, 'cautious', 'hiTotal')
          return hi === undefined
            ? v.toFixed(2)
            : `${v.toFixed(2)}x (${hi.toFixed(1)} cautious final HI)`
        },
        band: t.era1.hiRetentionCautious,
      },
      hiRetentionGreedy: {
        value: (pick) => {
          const hi = meanOf(pick, 'greedy', 'hiTotal')
          return hi === undefined ? 0 : hi / 100
        },
        text: (v, pick) => {
          const hi = meanOf(pick, 'greedy', 'hiTotal')
          return hi === undefined
            ? v.toFixed(2)
            : `${v.toFixed(2)}x (${hi.toFixed(1)} greedy final HI)`
        },
        band: t.era1.hiRetentionGreedy,
      },

      // --- Era II ---------------------------------------------------------
      // §14.3: "Cautious repays the engine loan | 65-80%". §5.16 buys the
      // engine on credit and §6.2's promise `p2_engine_paid` asks the same
      // question per run, so this row and that promise are one measurement.
      //
      // The denominator is the runs that *took* the loan. A family that never
      // bought the engine has not failed to repay it, and counting those runs
      // would make the band a statement about how attractive a 180-coin motor
      // is — which is §5.16's own question, not §14.3's.
      cautiousRepaysEngineLoan: {
        value: (pick) =>
          rate(
            (pick('cautious') ?? []).filter((r) => r.engineLoanTaken > 0),
            (r) => r.engineLoanPaidOut >= r.engineLoanTaken - 0.01,
          ),
        text: (v, pick) => {
          const n = (pick('cautious') ?? []).filter((r) => r.engineLoanTaken > 0).length
          return `${P(v)}${n === 0 ? ' — no run bought the engine' : ` of ${n} that did`}`
        },
        band: t.era2.cautiousRepaysEngineLoan,
      },

      // --- Era III --------------------------------------------------------
      // §5.5.2's offshore ground at the end of Era III, 0-100, split on §5.5.3's
      // practice. "Default fleet" is the runs *without* the practice: the
      // practice is the only rule in §5.5 that moves a ground the family does
      // not fish, so a "default" row that included the practice runs would be
      // the second row again.
      offshoreBankDefaultFleet: {
        value: (pick) => health(withPractice(allBots(pick), false)),
        text: (v, pick) => {
          const n = withPractice(allBots(pick), false).length
          return `${v.toFixed(1)} health over ${n} runs without the practice`
        },
        band: t.era3.offshoreBankDefaultFleet,
      },
      // §14.3's Era IV pair, one per sieve. Each is a rate over the runs of a
      // single bot, because the bot carries the policy: greedy's profile is the
      // loose sieve and cautious's is the strict one, and §14.3 names both by
      // name. Read with the run's own strict-sieve tally in the text, so a
      // sweep that judged a family which never dredged says so instead of
      // reporting 0% of runs with a bed collapsed for a boat that stayed
      // ashore.
      greedyCollapsesBed: {
        value: (pick) => rate(pick('greedy') ?? [], (r) => r.bedEverCollapsed),
        text: (v, pick) => {
          const rows = pick('greedy') ?? []
          return `${(v * 100).toFixed(1)}% of ${rows.length} runs (${mean(rows.map((r) => r.eraIncome)).toFixed(0)} coins a run)`
        },
        band: t.era4.greedyCollapsesBed,
      },
      cautiousStrictSieveCollapsesBed: {
        value: (pick) => rate(pick('cautious') ?? [], (r) => r.bedEverCollapsed),
        text: (v, pick) => {
          const rows = pick('cautious') ?? []
          const sieved = mean(rows.map((r) => r.strictSievedHauls))
          return `${(v * 100).toFixed(1)}% of ${rows.length} runs, ${sieved.toFixed(0)} strict-sieve hauls a run`
        },
        band: t.era4.cautiousStrictSieveCollapsesBed,
      },
      // The only ratio in §14.3: cautious's era income against greedy's, and the
      // band is 'cautious earns 10-25% less', so it is a two-bot cell and
      // neither half can be read alone.
      cautiousIncomeVsGreedy: {
        value: (pick) => {
          const c = pick('cautious') ?? []
          const g = pick('greedy') ?? []
          if (c.length === 0 || g.length === 0) return Number.NaN
          return mean(c.map((r) => r.eraIncome)) / mean(g.map((r) => r.eraIncome))
        },
        text: (v, pick) => {
          const c = mean((pick('cautious') ?? []).map((r) => r.eraIncome))
          const g = mean((pick('greedy') ?? []).map((r) => r.eraIncome))
          // §14.3 wants cautious *below* greedy, so the side matters as much as
          // the size: a ratio of 1.52 is not "52% outside the band", it is the
          // band read upside down, and printing it as a signed percentage hid
          // that behind a minus sign.
          const off = (v - 1) * 100
          return `${c.toFixed(0)} vs ${g.toFixed(0)} coins — cautious earns ${Math.abs(off).toFixed(1)}% ${off >= 0 ? 'MORE' : 'less'} than greedy`
        },
        band: t.era4.cautiousIncomeVsGreedy,
      },
      offshoreBankWithPractice: {
        value: (pick) => health(withPractice(allBots(pick), true)),
        text: (v, pick) => {
          const rows = withPractice(allBots(pick), true)
          if (rows.length === 0) return `no run carried the practice for 4 seasons in ${label}`
          return `${v.toFixed(1)} health over ${rows.length} runs with it (${mean(rows.map((r) => r.practiceSeasons[judgedEra] ?? 0)).toFixed(1)} seasons in ${label})`
        },
        band: t.era3.offshoreBankWithPractice,
      },
    }

    for (const spec of specs) {
      const how = measure[spec.key]
      const missing = spec.bots.filter((b) => rowsOf(b) === undefined)
      if (!how) {
        // Unreachable: a key in the era's list with no measurement here. The
        // test that every key in balance.targets.<era> is listed does not catch
        // this one, because the list and the measurement can both be forgotten
        // together — so it says so out loud rather than reporting a false PASS.
        out.push({
          name: `${label} ${spec.key}`,
          measured: 0,
          text: 'no measurement defined',
          pass: true,
          pending: true,
        })
        continue
      }
      if (missing.length > 0) {
        out.push({
          name: `${label} ${spec.key}`,
          measured: 0,
          text: `not run — needs ${spec.bots.length} cells (${spec.bots.join(' + ')}); try --bot=all`,
          pass: true,
          pending: true,
        })
        continue
      }
      // The pooled reading is the one §14.3 asks for, and it is what the verdict
      // says. The spread is the same measurement over one seed family each, so
      // the verdict can report how many families hold the band on their own
      // rather than leaving one pooled number to stand in for all of them.
      const value = how.value(pooled)
      const spread = familySpread(
        FAMILY_SEEDS.flatMap((family) => {
          const pick: Pick = (bot) => rowsOf(bot, family)
          return spec.bots.every((b) => pick(b) !== undefined)
            ? [{ family, value: how.value(pick) }]
            : []
        }),
        how.band.min,
        how.band.max,
      )
      out.push({
        name: `${label} ${spec.key}`,
        measured: value,
        // The band is printed from `how.band` — the same object `inBand` judges
        // against — rather than from the metric string beside the row. The three
        // rewritten Era I rows each moved and their metric strings did not, so
        // the verdict read "§14.3: 70-85%" while enforcing 88-98%: a report that
        // describes a target the game no longer has. One number, printed.
        //
        // Only the `points` rows are not rendered from the band. A difference in
        // HI is not a proportion, so a percentage would be a different quantity
        // wearing the same label — the HI row is min 40 and has to print as
        // "+40 points", not "≥ 4000%". `ratio` prints as a percentage and has
        // to: Era IV's income row is 1.08-1.18, and 108-118% is the only
        // spelling of it that reads. `health` prints the band's own numbers,
        // because it is a 0-100 scale and not a proportion — the harness was
        // printing the guide's "30-60 health" beside a band of 15-28 until this.
        text: `${how.text(value, pooled)}  · §14.3: ${
          spec.unit === 'points'
            ? spec.metric
            : bandText(how.band, '', spec.unit === 'health' ? 'plain' : 'percent')
        }`,
        pass: inBand(value, how.band.min, how.band.max),
        spread,
        unit: spec.unit,
      })
    }
  }
  return out
}

// ---------------------------------------------------------------------------
// CSV
// ---------------------------------------------------------------------------

const CSV_COLUMNS: Array<keyof RunRow> = [
  'seed',
  'family',
  'bot',
  'era',
  'blocks',
  'hauls',
  'crates',
  'gross',
  'sold',
  'stranded',
  'sunk',
  'storms',
  'finalCash',
  'paidAllNotes',
  'paidAllNotesEver',
  'sinkings',
  'bankSeized',
  'bankCoastal',
  'bankPelagic',
  'bankOffshore',
  'hiTotal',
  'hiHull',
  'condHull',
  'condRigging',
  'condSails',
  'condPaint',
  'condGear',
  'aborted',
]

function toCsv(rows: RunRow[]): string {
  const esc = (v: RunRow[keyof RunRow]): string => {
    const s = String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return [
    CSV_COLUMNS.join(','),
    ...rows.map((r) => CSV_COLUMNS.map((c) => esc(r[c])).join(',')),
  ].join('\n')
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

const cells = sweep()
const allRows = cells.flatMap((c) => c.rows)

if (CSV_PATH) {
  mkdirSync(dirname(CSV_PATH), { recursive: true })
  writeFileSync(CSV_PATH, `${toCsv(allRows)}\n`)
}

if (AS_JSON) {
  console.log(
    JSON.stringify(
      {
        mode: CAMPAIGN ? 'campaign' : 'sea',
        era: ERA,
        eraChain: ERA_CHAIN,
        bots: BOTS,
        runs: RUNS,
        seed: SEED_BASE,
        // A saved sweep is a record, and a record of 595 runs has to say
        // whether that is 595 seeds or seven families of 85 — the two have very
        // different standard errors and the file alone cannot tell them apart.
        families: FAMILY_SEEDS,
        csv: CSV_PATH ?? null,
        cells: cells.map((c) => ({
          label: c.label,
          blocks: mean(c.rows.map((r) => r.blocks)),
          hauls: mean(c.rows.map((r) => r.hauls)),
          crates: mean(c.rows.map((r) => r.crates)),
          gross: mean(c.rows.map((r) => r.gross)),
          sold: mean(c.rows.map((r) => r.sold)),
          strandedRate: c.rows.filter((r) => r.stranded > 0).length / Math.max(1, c.rows.length),
          sunkRate: c.rows.filter((r) => r.sunk > 0).length / Math.max(1, c.rows.length),
          finalCash: mean(c.rows.map((r) => r.finalCash)),
          // §6: what the transition did, so a run that crossed an era reports
          // the crossing and not only its totals.
          engineRate: c.rows.filter((r) => r.hasEngine > 0).length / Math.max(1, c.rows.length),
          engineDays: mean(c.rows.map((r) => r.engineDays)),
          handovers: mean(c.rows.map((r) => r.handovers)),
          knowledgePassed: mean(c.rows.map((r) => r.knowledgePassed)),
          fleetRep: mean(c.rows.map((r) => r.fleetRep)),
          prejudiceSeasons: mean(c.rows.map((r) => r.prejudiceSeasons)),
          fleetRepMax: mean(c.rows.map((r) => r.fleetRepMax)),
          seasonsAtCap: mean(c.rows.map((r) => r.seasonsAtCap)),
          promiseKept: c.rows.filter((r) => r.promiseKept).length / Math.max(1, c.rows.length),
        })),
        targets: judge(cells),
      },
      null,
      2,
    ),
  )
  process.exit(0)
}

const mode = CAMPAIGN
  ? `campaign, ${ERA_CHAIN.join('→')}, ${BOTS.join(' + ')}, ${CHAPTER_YEARS} chapter-years, ${SPAN}`
  : 'sortie'
console.log(
  `§14.2 simulation — ${mode}, ${RUNS} runs per cell` +
    // A cell of 595 is not 595 independent runs: with `--families=7` it is
    // seven families of 85, and the difference is the whole reason the spread
    // below exists. A reader who takes 595 as one sample is reading a number
    // with a standard error a third of what they think it is.
    (FAMILIES > 1 ? ` x ${FAMILIES} seed families` : '') +
    `, seed "${SEED_BASE}"\n` +
    (CSV_PATH ? `CSV: ${CSV_PATH}\n` : ''),
)

const f2 = (n: number) => n.toFixed(2).padStart(7)
console.log(
  'cell'.padEnd(26) +
    'runs'.padStart(5) +
    'blocks'.padStart(8) +
    'p95'.padStart(7) +
    'hauls'.padStart(7) +
    'crates'.padStart(8) +
    'gross'.padStart(8) +
    'sold'.padStart(7) +
    'strand'.padStart(7) +
    'sunk'.padStart(6) +
    'cash'.padStart(8) +
    'aborted'.padStart(9),
)
console.log('─'.repeat(113))
for (const cell of cells) {
  const blocks = cell.rows.map((r) => r.blocks)
  const aborted = cell.rows.filter((r) => r.aborted).length
  console.log(
    cell.label.padEnd(26) +
      String(cell.rows.length).padStart(5) +
      f2(mean(blocks)) +
      percentile(blocks, 0.95).toFixed(2).padStart(7) +
      f2(mean(cell.rows.map((r) => r.hauls))) +
      f2(mean(cell.rows.map((r) => r.crates))) +
      f2(mean(cell.rows.map((r) => r.gross))) +
      f2(mean(cell.rows.map((r) => r.sold))) +
      P(cell.rows.filter((r) => r.stranded > 0).length / Math.max(1, cell.rows.length)).padStart(
        7,
      ) +
      P(cell.rows.filter((r) => r.sunk > 0).length / Math.max(1, cell.rows.length)).padStart(6) +
      f2(mean(cell.rows.map((r) => r.finalCash))) +
      String(aborted).padStart(9),
  )
}

if (CAMPAIGN && ERA_CHAIN.length > 1) {
  // §6. A run that crossed an era has to report the crossing, because the
  // numbers above are two eras pooled and a reader would take them for one.
  // Four things are the transition: the engine (§5.16), the knowledge that
  // passed (§5.13.4), the fleet's cap (§6.2) and the days the install cost.
  console.log('\n§6 the transition:')
  for (const cell of cells) {
    const rows = cell.rows
    const engine = rows.filter((r) => r.hasEngine > 0).length
    const signed = rows.filter((r) => r.engineLoanTaken > 0)
    console.log(
      `  ${cell.label.padEnd(30)} engine ${P(engine / Math.max(1, rows.length))}` +
        `   install days ${f2(mean(rows.map((r) => r.engineDays)))}` +
        `   knowledge passed ${f2(mean(rows.map((r) => r.knowledgePassed)))}` +
        `   fleet rep ${f2(mean(rows.map((r) => r.fleetRep)))}` +
        `   range ${f2(mean(rows.map((r) => r.fleetRepMin)))}-${f2(mean(rows.map((r) => r.fleetRepMax)))}` +
        `   at cap ${P(rows.filter((r) => r.seasonsAtCap > 0).length / Math.max(1, rows.length))}` +
        `   distrusted ${P(rows.filter((r) => r.seasonsDistrusted > 0).length / Math.max(1, rows.length))}` +
        `   p2_respect ${P(rows.filter((r) => r.promiseKept).length / Math.max(1, rows.length))}` +
        `   pescheria rep ${f2(mean(rows.map((r) => r.pescheriaRep)))}` +
        `   p.range ${f2(mean(rows.map((r) => r.pescheriaRepMin)))}-${f2(mean(rows.map((r) => r.pescheriaRepMax)))}` +
        `   p.respected ${P(rows.filter((r) => r.seasonsPescheriaRespected > 0).length / Math.max(1, rows.length))}` +
        `   p.distrusted ${P(rows.filter((r) => r.seasonsPescheriaDistrusted > 0).length / Math.max(1, rows.length))}` +
        `   village rep ${f2(mean(rows.map((r) => r.villageRep)))}` +
        `   v.range ${f2(mean(rows.map((r) => r.villageRepMin)))}-${f2(mean(rows.map((r) => r.villageRepMax)))}` +
        `   v.trattoria ${P(rows.filter((r) => r.seasonsVillageTrattoria > 0).length / Math.max(1, rows.length))}` +
        `   v.distrusted ${P(rows.filter((r) => r.seasonsVillageDistrusted > 0).length / Math.max(1, rows.length))}` +
        `   c.rep ${f2(mean(rows.map((r) => r.capitaneriaRep)))}` +
        `   c.min ${f2(mean(rows.map((r) => r.capitaneriaMin)))}` +
        `   c.insp ${P(rows.filter((r) => r.capitaneriaInspections > 0).length / Math.max(1, rows.length))}` +
        `   h.rep ${f2(mean(rows.map((r) => r.hoteliersRep)))}` +
        `   h.min ${f2(mean(rows.map((r) => r.hoteliersMin)))}` +
        `   h.missed ${P(rows.filter((r) => r.hoteliersMissed > 0).length / Math.max(1, rows.length))}` +
        `   late seasons ${f2(mean(rows.map((r) => r.lateSeasons)))}` +
        (signed.length > 0
          ? `   loan repaid ${P(
              signed.filter((r) => r.engineLoanPaidOut >= r.engineLoanTaken - 0.01).length /
                signed.length,
            )} of ${signed.length} borrowers`
          : '   no borrowers'),
    )
  }
}

if (CAMPAIGN) {
  // Pooled across cells, so with `--bot=all` this is every bot's households
  // mixed and the label has to say so. A rate averaged over five different
  // policies is not a rate §14.3 names, and printing it unqualified next to
  // the per-cell table is how a 5-bot run gets misread as a cautious run.
  const pooled = BOTS.length > 1 ? 'pooled over every bot' : BOTS[0]!
  const notes = allRows.filter((r) => r.paidAllNotes).length
  const neverLate = allRows.filter((r) => r.paidAllNotesEver).length
  const seized = allRows.filter((r) => r.bankSeized > 0).length
  console.log(
    `\nhouseholds that cleared every note (${pooled}): ${notes}/${allRows.length} (${P(
      notes / Math.max(1, allRows.length),
    )})` +
      `   never overdue: ${P(neverLate / Math.max(1, allRows.length))}` +
      `   bank seized: ${P(seized / Math.max(1, allRows.length))}`,
  )
  console.log(
    `bank at era end (${pooled}): ` +
      ['coastal', 'pelagic', 'offshore']
        .map(
          (g) =>
            `${g} ${mean(allRows.map((r) => r[`bank${g[0]!.toUpperCase()}${g.slice(1)}` as keyof RunRow] as number)).toFixed(1)}`,
        )
        .join('   '),
  )
}

const verdicts = judge(cells)
console.log('\n§14.3 targets (from balance.json):')
if (verdicts.length === 0) {
  // An `--era=epilogue` sweep ends in an era §14.3 gives no rows, and printing
  // the heading with nothing under it reads like a run that judged nothing and
  // found nothing wrong.
  console.log(
    `  —  the sweep ends in ${ERA_CHAIN[ERA_CHAIN.length - 1] ?? 'e1'}, which has no §14.3 rows`,
  )
}
for (const v of verdicts) {
  const mark = v.pending ? '—' : v.pass ? 'PASS' : 'FAIL'
  // A pooled PASS that only some seed families hold is the reading that has been
  // misleading this table since the era grew to 36 seasons, so the count is on
  // the line itself rather than in a footnote three rows down.
  const held = v.spread ? `  · ${v.spread.inBand}/${v.spread.total} families in band` : ''
  console.log(`  ${mark}  ${v.name.padEnd(34)} ${v.text}${held}`)
}
const spreads = verdicts.filter((v) => v.spread)
if (spreads.length > 0) {
  // The range, per target, over seed families rather than over runs. This is
  // the reading §14.4 actually asks for - "three runs of 10,000" - compressed
  // into something a terminal can print, and the reason a band that holds on
  // the average and on four families out of seven is not a band.
  console.log(
    `\n§14.4 seed-family spread (${FAMILIES} families x ${RUNS} runs a cell, ${FAMILY_SEEDS.join(', ')}):`,
  )
  console.log(
    'target'.padEnd(34) +
      'min'.padStart(9) +
      'max'.padStart(9) +
      'in band'.padStart(10) +
      'overshoot'.padStart(11),
  )
  console.log('─'.repeat(73))
  for (const v of spreads) {
    const s = v.spread!
    // Three spellings for four units. A health band is 0-100, so it prints as a
    // plain number: a column of "40.0%" beside a band of 30-60 would be a rate
    // the guide never asked for, and the `+` belongs to a difference and not to
    // a level. `ratio` falls through to the percentage with `rate`, which is
    // right: it is a proportion, and only its ceiling is different.
    const fmt = (n: number): string =>
      v.unit === 'points'
        ? `${n >= 0 ? '+' : ''}${n.toFixed(1)}`
        : v.unit === 'health'
          ? n.toFixed(1)
          : P(n)
    console.log(
      v.name.padEnd(34) +
        fmt(s.min).padStart(9) +
        fmt(s.max).padStart(9) +
        `${s.inBand}/${s.total}`.padStart(10) +
        (s.overshoot > 0 ? `${s.overshoot.toFixed(2)} bands`.padStart(11) : '—'.padStart(11)),
    )
  }
  console.log(
    'overshoot is how far the worst family sits outside its band, in band widths; 0 is a band the families all hold.',
  )
}
const blocking = verdicts.filter((v) => !v.pending && !v.pass)
if (blocking.length > 0) {
  console.log(
    `\n${blocking.length} target(s) outside band. §14.4 closes a layer only when its targets pass three runs of 10,000.`,
  )
}
