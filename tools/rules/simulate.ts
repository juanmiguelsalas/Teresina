/**
 * Headless sea-table simulation — `npm run sea:sim`.
 *
 * Runs the loop in `src/core/sea` over many seeds and prints what actually
 * happens, which is the only way to answer questions like "is largo worth the
 * risk" before a human has played a single day. §14.4 will hang the real
 * balance targets off this once the economy exists; for now it is a
 * measurement tool, and it deliberately reports rather than judges.
 *
 *   npx tsx tools/rules/simulate.ts                  # the default sweep
 *   npx tsx tools/rules/simulate.ts --seeds 500
 *   npx tsx tools/rules/simulate.ts --zone largo --season winter
 *   npx tsx tools/rules/simulate.ts --json           # machine-readable
 *
 * Everything here is read-only with respect to the rules. The tool exists to be
 * pointed at a change and asked "did that make the game better or worse".
 */
import { createStreams, dayStreams, dayIndex } from '../../src/core/rng.js'
import { beginDay, seaStep, type SeaStreams } from '../../src/core/sea/sortie.js'
import { defaultPolicy, type SortieRun } from '../../src/core/sea/policy.js'
import { SPECIES, ZONES } from '../../src/core/sea/catch.js'
import type { Action, GameState, Season, SpeciesId, ZoneId } from '../../src/core/types.js'

// ---------------------------------------------------------------------------
// Arguments
// ---------------------------------------------------------------------------

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] : undefined
}
function has(name: string): boolean {
  return process.argv.includes(`--${name}`)
}

const SEEDS = Number(arg('seeds') ?? 200)
const ONLY_SEASON = arg('season') as Season | undefined
const ONLY_ZONE = arg('zone') as ZoneId | undefined
const AS_JSON = has('json')
const CREW = ['bepi', 'nina'] as const

const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter']
const ZONES_FISHING: ZoneId[] = ['sotto_costa', 'mezzo', 'largo']

// ---------------------------------------------------------------------------
// A day, built the way the game would build it
// ---------------------------------------------------------------------------

function makeState(seed: string, year: number, season: Season, day: number): GameState {
  return {
    version: 1,
    seed,
    era: 'e1',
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

function playOne(seed: string, zone: ZoneId, year: number, season: Season, day: number): SortieRun {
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
  const actions: Action[] = [prep]

  let steps = 0
  while (steps < 40) {
    const sortie = state.sortie
    if (!sortie) break
    if (sortie.phase === 'arrived' || sortie.phase === 'sunk' || sortie.phase === 'stranded') {
      break
    }
    const action = defaultPolicy(state, context)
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

// ---------------------------------------------------------------------------
// Measurement
// ---------------------------------------------------------------------------

interface Row {
  season: Season
  zone: ZoneId
  arrived: number
  stranded: number
  sunk: number
  crates: number
  gross: number
  hauls: number
  storms: number
  nights: number
  blocks: number
  scars: number
  gearLeft: number
  species: Record<string, number>
}

function measure(season: Season, zone: ZoneId): Row {
  const row: Row = {
    season,
    zone,
    arrived: 0,
    stranded: 0,
    sunk: 0,
    crates: 0,
    gross: 0,
    hauls: 0,
    storms: 0,
    nights: 0,
    blocks: 0,
    scars: 0,
    gearLeft: 0,
    species: {},
  }

  for (let i = 0; i < SEEDS; i++) {
    // The seed is derived from the sweep coordinates so a row is reproducible
    // on its own, and the day advances so the calendar is exercised.
    const seed = `sim-${season}-${zone}-${i}`
    const day = (i % 6) + 1
    const year = 1948 + (i % 8)
    const run = playOne(seed, zone, year, season, day)
    const state = run.state

    const phase = state.sortie?.phase
    if (phase === 'arrived') row.arrived += 1
    else if (phase === 'stranded') row.stranded += 1
    else if (phase === 'sunk') row.sunk += 1

    row.crates += state.catchStore.length
    // Gross is what §5.12.5 calls the sortie gross: the landed catch at base
    // value, before the market. The market does not exist yet.
    for (const crate of state.catchStore) row.gross += crate.value
    row.hauls += run.emitted.filter((e) => e.type === 'HAUL_DRAWN').length
    row.storms += run.emitted.filter((e) => e.type === 'STORM').length
    row.nights += run.emitted.filter((e) => e.type === 'NIGHT_AT_SEA').length
    row.blocks += state.sortie?.block ?? 0
    row.scars += state.scars.length
    row.gearLeft += state.boat.condition.gear ?? 0
    for (const crate of state.catchStore) {
      row.species[crate.species] = (row.species[crate.species] ?? 0) + 1
    }
  }

  return row
}

const seasons = ONLY_SEASON ? [ONLY_SEASON] : SEASONS
const zones = ONLY_ZONE ? [ONLY_ZONE] : ZONES_FISHING
const rows = seasons.flatMap((season) => zones.map((zone) => measure(season, zone)))

if (AS_JSON) {
  console.log(JSON.stringify({ seeds: SEEDS, rows }, null, 2))
  process.exit(0)
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

const pct = (n: number) => `${((n / SEEDS) * 100).toFixed(0).padStart(3)}%`
const avg = (n: number) => (n / SEEDS).toFixed(2).padStart(6)

console.log(`sea table simulation — ${SEEDS} seeds per cell, crew ${CREW.join('+')}, Era I\n`)
console.log(
  'season  zone          arrive  strand  sunk   crates  gross  hauls  storms  nights  blocks  scars  gear',
)
console.log('─'.repeat(104))
for (const row of rows) {
  console.log(
    `${row.season.padEnd(7)} ${row.zone.padEnd(13)} ${pct(row.arrived)} ${pct(row.stranded)} ${pct(row.sunk)}` +
      ` ${avg(row.crates)} ${avg(row.gross).padStart(6)} ${avg(row.hauls)} ${avg(row.storms)}` +
      ` ${avg(row.nights)} ${avg(row.blocks)} ${avg(row.scars)} ${avg(row.gearLeft)}`,
  )
}

console.log(
  '\n§5.12.5 target: sortie gross 30–50 coins in spring/autumn, cautious player 3–4 per season',
)
const sa = rows.filter(
  (r) => (r.season === 'spring' || r.season === 'autumn') && r.zone === 'mezzo',
)
for (const row of sa) {
  const gross = row.gross / SEEDS
  const inBand = gross >= 30 && gross <= 50
  console.log(
    `  ${row.season} mezzo: ${gross.toFixed(1)} coins/sortie ${inBand ? '— in band' : '— outside 30–50'}`,
  )
}

console.log('\nspecies landed (all cells, share of crates):')
const totals = new Map<SpeciesId, number>()
for (const row of rows) {
  for (const [id, n] of Object.entries(row.species)) {
    totals.set(id as SpeciesId, (totals.get(id as SpeciesId) ?? 0) + n)
  }
}
const grand = [...totals.values()].reduce((a, b) => a + b, 0)
const ranked = [...totals.entries()].sort((a, b) => b[1] - a[1])
for (const [id, n] of ranked) {
  const def = SPECIES[id]
  const bar = '█'.repeat(Math.round((n / grand) * 60))
  console.log(
    `  ${id.padEnd(16)} ${((n / grand) * 100).toFixed(1).padStart(5)}%  ${String(n).padStart(5)}  ${def?.nameIt ?? ''}  ${bar}`,
  )
}
const never = Object.keys(SPECIES).filter((id) => !totals.has(id as SpeciesId))
if (never.length > 0) {
  console.log(`\n  never landed: ${never.join(', ')}`)
}
console.log(`\nzone distances: ${ZONES_FISHING.map((z) => `${z}=${ZONES[z].distance}`).join(' ')}`)
