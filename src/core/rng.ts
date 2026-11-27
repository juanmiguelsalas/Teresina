/**
 * Deterministic randomness for Teresina (§13.5).
 *
 * Three requirements, and they are the reason this is a bespoke module rather
 * than a library:
 *
 *  1. A day replays identically. The same save, reloaded and replayed, must
 *     produce the same weather, the same catch and the same events.
 *  2. Adding a random call in one system never changes another system's
 *     results. Without that, every balance tweak re-rolls the whole game and no
 *     simulation result is comparable to the previous one.
 *  3. No Math.random, no Date. The core runs in Node for the sim harness
 *     (§13.1), and millions of steps must be reproducible.
 *
 * The mechanism for (2) is one independent generator per subsystem, each seeded
 * from a hash of the save seed, the stream name and the day index — so a stream
 * is a pure function of its label and never of how many numbers another stream
 * has drawn.
 *
 * The implementations below are Chris Doty-Humphrey's sfc32 and cyrb128, which
 * are public domain. They are reproduced verbatim and must not be "improved":
 * golden replays across the whole project are keyed to their exact output, so
 * a change here invalidates every recorded run. There is a known-answer test
 * pinning that output.
 */
import { RNG_STREAMS, type RngState, type RngStreamId, type RngStreams } from './types.js'

// ---------------------------------------------------------------------------
// cyrb128 — string hash producing four 32-bit seed words
// ---------------------------------------------------------------------------

export function cyrb128(input: string): RngState {
  let h1 = 1779033703
  let h2 = 3144134277
  let h3 = 1013904242
  let h4 = 2773480762

  for (let i = 0; i < input.length; i++) {
    const k = input.charCodeAt(i)
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067)
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233)
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213)
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179)
  }

  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067)
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233)
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213)
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179)

  return [(h1 ^ h2 ^ h3 ^ h4) >>> 0, (h2 ^ h1) >>> 0, (h3 ^ h1) >>> 0, (h4 ^ h1) >>> 0]
}

// ---------------------------------------------------------------------------
// sfc32 — the generator
// ---------------------------------------------------------------------------

/**
 * sfc32 returns floats in [0, 1) from four words of state. Fast, passes
 * PractRand, and its state is small enough to sit in a save file.
 *
 * The state is a shared mutable object rather than four closed-over locals, so
 * that a generator and its own `getState`/`setState` always agree. Capturing the
 * words as locals is the natural way to write this and it is wrong: the closure
 * keeps advancing its own copy, so restoring a saved state changes nothing and
 * the save/load resume of §3.4 fails silently, reproducing the same day forever.
 */
export function sfc32(state: RngState): Sfc32 {
  return { state: [state[0] | 0, state[1] | 0, state[2] | 0, state[3] | 0] }
}

export interface Sfc32 {
  /** The four words of state, in place. Mutating them reseeds the generator. */
  state: [number, number, number, number]
}

export function sfc32Next(gen: Sfc32): number {
  const s = gen.state
  let a = s[0] | 0
  let b = s[1] | 0
  let c = s[2] | 0
  let d = s[3] | 0
  const t = (((a + b) | 0) + d) | 0
  d = (d + 1) | 0
  a = b ^ (b >>> 9)
  b = (c + (c << 3)) | 0
  c = (c << 21) | (c >>> 11)
  c = (c + t) | 0
  s[0] = a
  s[1] = b
  s[2] = c
  s[3] = d
  return (t >>> 0) / 4294967296
}

// ---------------------------------------------------------------------------
// Rng
// ---------------------------------------------------------------------------

export class Rng {
  private readonly gen: Sfc32
  /** How many numbers this generator has produced. Never affects output. */
  private count = 0

  constructor(state: RngState) {
    this.gen = sfc32(state)
  }

  /** The seed state, for the save file. */
  static fromSeed(...parts: Array<string | number>): Rng {
    return new Rng(cyrb128(seedLabel(parts)))
  }

  /** Float in [0, 1). */
  next(): number {
    this.count++
    return sfc32Next(this.gen)
  }

  /** Integer in [min, max) — half-open, so it composes with array indices. */
  int(min: number, max: number): number {
    if (max <= min) return min
    return min + Math.floor(this.next() * (max - min))
  }

  /**
   * Integer in [min, max], both ends included. Named apart from `int` on
   * purpose: a d20 and an array index want opposite conventions, and guessing
   * wrong is a silent off-by-one.
   */
  intInclusive(min: number, max: number): number {
    return this.int(min, max + 1)
  }

  /** Float in [min, max). */
  range(min: number, max: number): number {
    return min + this.next() * (max - min)
  }

  /** True with the given probability. Accepts 0 and 1 exactly. */
  chance(probability: number): boolean {
    if (probability <= 0) return false
    if (probability >= 1) return true
    return this.next() < probability
  }

  /** One element. Throws on an empty list rather than returning undefined. */
  pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new Error('Rng.pick: empty list')
    return items[this.int(0, items.length)]!
  }

  /**
   * One element, chosen proportionally to its weight. This is the draw the
   * catch deck needs (§5.4.2): species weighted by zone, season and the health
   * of their bank group.
   */
  weighted<T>(items: readonly T[], weightOf: (item: T) => number): T {
    if (items.length === 0) throw new Error('Rng.weighted: empty list')

    let total = 0
    for (const item of items) {
      const w = weightOf(item)
      if (!Number.isFinite(w) || w < 0) {
        throw new Error(`Rng.weighted: bad weight ${w} for ${String(item)}`)
      }
      total += w
    }
    if (total <= 0) throw new Error('Rng.weighted: total weight is zero')

    let roll = this.next() * total
    for (const item of items) {
      roll -= weightOf(item)
      if (roll < 0) return item
    }
    // Only reachable through float error at the very top of the range.
    return items[items.length - 1]!
  }

  /** Fisher-Yates on a copy. Returns new; the input is never mutated. */
  shuffle<T>(items: readonly T[]): T[] {
    const out = items.slice()
    for (let i = out.length - 1; i > 0; i--) {
      const j = this.int(0, i + 1)
      const tmp = out[i]!
      out[i] = out[j]!
      out[j] = tmp
    }
    return out
  }

  /** Draws `count` floats, for callers that want a vector at once. */
  floats(count: number): number[] {
    const out: number[] = []
    for (let i = 0; i < count; i++) out.push(this.next())
    return out
  }

  /** Current state, for the save file. */
  getState(): RngState {
    return [this.gen.state[0], this.gen.state[1], this.gen.state[2], this.gen.state[3]]
  }

  /** Restores a saved state, so a sortie resumes on the same card (§3.4). */
  setState(state: RngState): void {
    for (let i = 0; i < 4; i++) this.gen.state[i] = state[i]! | 0
    // The call counter is bookkeeping for diagnostics and deliberately not
    // rewound: it is not part of the generator's output.
  }

  /** How many numbers this generator has produced since seeding. */
  get calls(): number {
    return this.count
  }

  /** An independent generator derived from this one, for a nested scope. */
  fork(label: string): Rng {
    return new Rng(cyrb128(seedLabel([label, ...this.getState()])))
  }
}

// ---------------------------------------------------------------------------
// Seeding
// ---------------------------------------------------------------------------

/**
 * The canonical label for a seed.
 *
 * §13.5 writes `hash(saveSeed + stream + dayIndex)`. Plain concatenation is
 * ambiguous: save "ab" with stream "c" and day 1 collides with save "a", stream
 * "bc", day 1. Colons make the parts unambiguous, which matters because a
 * collision here would mean two different situations sharing a random history.
 */
export function seedLabel(parts: Array<string | number>): string {
  return parts.map((p) => String(p)).join(':')
}

// ---------------------------------------------------------------------------
// Day index
// ---------------------------------------------------------------------------

/** The prologue is 1948; day indices count forward from it. */
export const EPOCH_YEAR = 1948

export const DAYS_PER_SEASON = 6
export const WINTER_DAYS = 4

const SEASON_ORDER = ['spring', 'summer', 'autumn', 'winter'] as const

/**
 * An absolute day index, derived from the calendar rather than kept as a
 * running counter. A counter in the save can desync after a load; a pure
 * function of (year, season, day) cannot. It is also what makes a day replay
 * identically: nothing about how the player played affects it.
 */
export function dayIndex(year: number, season: string, day: number): number {
  const seasonIndex = SEASON_ORDER.indexOf(season as (typeof SEASON_ORDER)[number])
  if (seasonIndex === -1) throw new Error(`dayIndex: unknown season "${season}"`)
  if (day < 1) throw new Error(`dayIndex: day must be 1-based, got ${day}`)

  const perYear = DAYS_PER_SEASON * 3 + WINTER_DAYS
  return (year - EPOCH_YEAR) * perYear + seasonIndex * DAYS_PER_SEASON + (day - 1)
}

// ---------------------------------------------------------------------------
// The seven streams
// ---------------------------------------------------------------------------

/**
 * One generator per subsystem, each reseeded for the day. The streams never
 * observe each other, which is requirement (2) above.
 */
export function dayStreams(saveSeed: string, index: number): Record<RngStreamId, Rng> {
  const out = {} as Record<RngStreamId, Rng>
  for (const stream of RNG_STREAMS) {
    out[stream] = Rng.fromSeed(saveSeed, stream, index)
  }
  return out
}

export function createStreams(saveSeed: string, index: number): RngStreams {
  const out = {} as RngStreams
  for (const stream of RNG_STREAMS) {
    out[stream] = Rng.fromSeed(saveSeed, stream, index).getState()
  }
  return out
}

/** Rebind the existing generators to a new day, keeping their objects alive. */
export function advanceDay(
  streams: Record<RngStreamId, Rng>,
  saveSeed: string,
  index: number,
): void {
  for (const stream of RNG_STREAMS) {
    streams[stream]!.setState(Rng.fromSeed(saveSeed, stream, index).getState())
  }
}

export function captureState(streams: Record<RngStreamId, Rng>): RngStreams {
  const out = {} as RngStreams
  for (const stream of RNG_STREAMS) {
    out[stream] = streams[stream]!.getState()
  }
  return out
}

export function restoreState(
  streams: Record<RngStreamId, Rng>,
  state: RngStreams,
): Record<RngStreamId, Rng> {
  for (const stream of RNG_STREAMS) {
    const saved = state[stream]
    if (!saved) {
      throw new Error(`restoreState: save is missing stream "${stream}"`)
    }
    streams[stream]!.setState(saved)
  }
  return streams
}

/**
 * A generator outside the seven day-scoped streams — an interlude spanning
 * years, or the NPC sails generated once per era. Same machinery, different
 * label, so it inherits the same guarantees.
 */
export function scopedRng(saveSeed: string, label: string): Rng {
  return Rng.fromSeed(saveSeed, label)
}
