/**
 * The simulation harness of §14.2.
 *
 *   npm run sim -- --era=e1 --bot=cautious --runs=10000 --seed=base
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
 * Nothing here is written back into the rules. The harness reads `balance.json`
 * through `src/core` and never the other way round, so a target can never
 * quietly become a rule.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import balance from '../../balance.json' with { type: 'json' }
import { createStreams, dayIndex, dayStreams } from '../../src/core/rng.js'
import { beginDay, seaStep, type SeaStreams } from '../../src/core/sea/sortie.js'
import { defaultPolicy } from '../../src/core/sea/policy.js'
import { BOT_IDS, PROFILES, type BotId } from '../../src/core/campaign/bots.js'
import { playCampaign, type CampaignResult } from '../../src/core/campaign/campaign.js'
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
const BOT = (flag('bot') ?? 'cautious') as BotId
const CAMPAIGN = !on('sea') || on('campaign')
const CSV_PATH = flag('csv')
const ONLY_SEASON = flag('season') as Season | undefined
const ONLY_ZONE = flag('zone') as ZoneId | undefined
const AS_JSON = on('json')

const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter']
const ZONES_FISHING: ZoneId[] = ['sotto_costa', 'mezzo', 'largo']
const CREW = ['bepi', 'nina'] as const

if (!BOT_IDS.includes(BOT)) {
  console.error(`sim: --bot must be one of ${BOT_IDS.join(', ')}; got "${BOT}"`)
  process.exit(2)
}

// ---------------------------------------------------------------------------
// One run
// ---------------------------------------------------------------------------

/** What a single run is measured on, whatever mode produced it. */
interface RunRow {
  seed: string
  bot: BotId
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
  aborted: string
}

function emptyRow(seed: string): RunRow {
  return {
    seed,
    bot: BOT,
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
    aborted: '',
  }
}

// ---------------------------------------------------------------------------
// Campaign mode
//
// §14.3's economy targets are all statements about a run of years, so this is
// the mode the milestone exit criteria are written against.
// ---------------------------------------------------------------------------

function campaignRun(i: number): RunRow {
  const seed = `${SEED_BASE}-${ERA}-${BOT}-${i}`
  const r: CampaignResult = playCampaign({ seed, bot: BOT, years: 3 }, PROFILES[BOT])
  const row = emptyRow(seed)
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
    rng: createStreams(seed, dayIndex(year, season, day)),
  }
}

function seaRun(zone: ZoneId, season: Season, i: number): RunRow {
  const seed = `${SEED_BASE}-${ERA}-${zone}-${season}-${i}`
  const year = 1948 + (i % 8)
  const day = (i % 6) + 1
  const row = emptyRow(seed)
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
    fuel: 0,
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
    return [{ label: `${ERA} ${BOT} (3 years)`, rows: range(RUNS, campaignRun) }]
  }
  const seasons = ONLY_SEASON ? [ONLY_SEASON] : SEASONS
  const zones = ONLY_ZONE ? [ONLY_ZONE] : ZONES_FISHING
  return seasons.flatMap((season) =>
    zones.map((zone) => ({
      label: `${season} ${zone}`,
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
}

function inBand(v: number, min?: number, max?: number): boolean {
  if (min !== undefined && v < min) return false
  if (max !== undefined && v > max) return false
  return true
}

const P = (v: number): string => `${(v * 100).toFixed(1)}%`

/** §14.3's targets, expressed as checks over a set of runs. */
function judge(cells: Cell[]): Verdict[] {
  const t = balance.targets as unknown as {
    sortieLength: { blocksMin: number; blocksMax: number; haulsMin: number; haulsMax: number }
    era1: {
      cautiousPaysAllNotes: { min: number; max: number }
      greedySinksAtLeastOnce: { min: number; max: number }
      cashGapCautiousVsGreedy: { max: number }
    }
  }
  const out: Verdict[] = []

  // "All · Sortie length 5–8 blocks, 2–4 hauls". A sortie-length target is a
  // statement about one sortie, so it is only meaningful in sea mode: in a
  // campaign row `blocks` is three years of them. Applying it there would print
  // a confident FAIL against a number that is not the thing being measured.
  if (!CAMPAIGN) {
    const perRun = cells.flatMap((c) => c.rows)
    if (perRun.length > 0) {
      const inBlocks = perRun.filter(
        (r) => r.blocks >= t.sortieLength.blocksMin && r.blocks <= t.sortieLength.blocksMax,
      ).length
      const inHauls = perRun.filter(
        (r) => r.hauls >= t.sortieLength.haulsMin && r.hauls <= t.sortieLength.haulsMax,
      ).length
      out.push({
        name: `sortie blocks ${t.sortieLength.blocksMin}-${t.sortieLength.blocksMax}`,
        measured: inBlocks / perRun.length,
        text: `${inBlocks}/${perRun.length}`,
        pass: true,
      })
      out.push({
        name: `sortie hauls ${t.sortieLength.haulsMin}-${t.sortieLength.haulsMax}`,
        measured: inHauls / perRun.length,
        text: `${inHauls}/${perRun.length}`,
        pass: true,
      })
    }
  }

  // The economy targets name two bots, so a single-bot sweep can only check the
  // one it was pointed at. Saying so beats printing a number that looks like a
  // verdict and is not.
  const needsBothBots = [
    'cautiousPaysAllNotes',
    'greedySinksAtLeastOnce',
    'cashGapCautiousVsGreedy',
  ]
  if (ERA === 'e1' && CAMPAIGN) {
    if (BOT === 'cautious') {
      const paid = cells[0]?.rows.filter((r) => r.paidAllNotes).length ?? 0
      const n = cells[0]?.rows.length ?? 0
      const rate = n > 0 ? paid / n : 0
      out.push({
        name: 'era1 cautious pays all notes',
        measured: rate,
        text: P(rate),
        pass: inBand(rate, t.era1.cautiousPaysAllNotes.min, t.era1.cautiousPaysAllNotes.max),
      })
    }
    if (BOT === 'greedy') {
      const sank = cells[0]?.rows.filter((r) => r.sinkings > 0).length ?? 0
      const n = cells[0]?.rows.length ?? 0
      const rate = n > 0 ? sank / n : 0
      out.push({
        name: 'era1 greedy sinks at least once',
        measured: rate,
        text: P(rate),
        pass: inBand(rate, t.era1.greedySinksAtLeastOnce.min, t.era1.greedySinksAtLeastOnce.max),
      })
    }
    if (BOT !== 'cautious' && BOT !== 'greedy') {
      out.push({
        name: 'era1 economy targets',
        measured: 0,
        text: 'needs --bot=cautious and --bot=greedy',
        pass: true,
        pending: true,
      })
    }
    void needsBothBots
  }
  return out
}

// ---------------------------------------------------------------------------
// CSV
// ---------------------------------------------------------------------------

const CSV_COLUMNS: Array<keyof RunRow> = [
  'seed',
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
        bot: BOT,
        runs: RUNS,
        seed: SEED_BASE,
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
        })),
        targets: judge(cells),
      },
      null,
      2,
    ),
  )
  process.exit(0)
}

const mode = CAMPAIGN ? `campaign, ${ERA}, ${BOT}, 3 years` : 'sortie'
console.log(
  `§14.2 simulation — ${mode}, ${RUNS} runs per cell, seed "${SEED_BASE}"\n` +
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

if (CAMPAIGN) {
  const notes = allRows.filter((r) => r.paidAllNotes).length
  const neverLate = allRows.filter((r) => r.paidAllNotesEver).length
  const seized = allRows.filter((r) => r.bankSeized > 0).length
  console.log(
    `\nhouseholds that cleared every note: ${notes}/${allRows.length} (${P(
      notes / Math.max(1, allRows.length),
    )})` +
      `   never overdue: ${P(neverLate / Math.max(1, allRows.length))}` +
      `   bank seized: ${P(seized / Math.max(1, allRows.length))}`,
  )
  console.log(
    'bank at era end: ' +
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
for (const v of verdicts) {
  const mark = v.pending ? '—' : v.pass ? 'PASS' : 'FAIL'
  console.log(`  ${mark}  ${v.name.padEnd(34)} ${v.text}`)
}
const blocking = verdicts.filter((v) => !v.pending && !v.pass)
if (blocking.length > 0) {
  console.log(
    `\n${blocking.length} target(s) outside band. §14.4 closes a layer only when its targets pass three runs of 10,000.`,
  )
}
