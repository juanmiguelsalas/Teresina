import type { BankGroup, EraId, GameState, Season, ZoneId } from '../../src/core/types.js'
import { createStreams, dayStreams, dayIndex, type Rng } from '../../src/core/rng.js'
import { beginDay, type SeaContext, type SeaStreams } from '../../src/core/sea/sortie.js'

/** A state that is valid enough to sail: Era I starting boat, 1948 spring. */
export function makeState(overrides: Partial<GameState> = {}): GameState {
  const base: GameState = {
    version: 1,
    seed: 'sea-test',
    era: 'e1',
    date: { year: 1948, season: 'spring', day: 1 },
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
    family: {
      morale: 60,
      heir: { id: 'nina', seaCall: 0, shoreCall: 0 },
      crew: ['bepi'],
    },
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
    rng: createStreams('sea-test', 0),
  }
  return { ...base, ...overrides }
}

export function allBanks(state: GameState): Record<BankGroup, number> {
  return {
    coastal: state.banks.coastal,
    pelagic: state.banks.pelagic,
    offshore: state.banks.offshore,
    shellfish: 0,
  }
}

export interface DayHarness {
  state: GameState
  streams: SeaStreams
  context: SeaContext
  forecast: ReturnType<typeof beginDay>['forecast']
  emitted: ReturnType<typeof beginDay>['emitted']
  /** A fresh, identically-seeded set of the four sea streams. */
  clone(): DayHarness
}

/**
 * Build a day at sea: the state, the day's four live generators, and the dawn
 * context (deck, forecast, fleet). `clone()` gives a byte-identical twin for
 * A/B comparisons, which is how the isolation tests work.
 */
export function makeDay(
  options: {
    seed?: string
    era?: EraId
    season?: Season
    day?: number
    year?: number
    zone?: ZoneId
    knowledge?: string[]
    state?: Partial<GameState>
  } = {},
): DayHarness {
  const seed = options.seed ?? 'sea-test'
  const season = options.season ?? 'spring'
  const day = options.day ?? 1
  const year = options.year ?? 1948

  const build = (): DayHarness => {
    const state = makeState({
      seed,
      era: options.era ?? 'e1',
      date: { year, season, day },
      ...options.state,
    })
    state.rng = createStreams(seed, dayIndex(year, season, day))
    const streams = dayStreams(seed, dayIndex(year, season, day)) as SeaStreams
    const { context, forecast, emitted } = beginDay(state, streams, {
      knowledge: options.knowledge,
    })
    return { state, streams, context, forecast, emitted, clone: build }
  }

  return build()
}

/** Count how many numbers each stream has produced, for isolation assertions. */
export function drawCounts(streams: SeaStreams): Record<string, number> {
  return Object.fromEntries(Object.entries(streams).map(([k, v]) => [k, (v as Rng).calls]))
}
