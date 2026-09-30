import { describe, expect, it } from 'vitest'
import {
  Rng,
  createStreams,
  cyrb128,
  dayStreams,
  scopedRng,
  seedLabel,
  sfc32,
  sfc32Next,
} from '../../src/core/rng.js'
import { RNG_STREAMS } from '../../src/core/types.js'

/**
 * Unit tests for the generator itself.
 *
 * The known-answer test at the top is the load-bearing one. §13.10 makes golden
 * replays (`seed + actions -> state hash`) a CI gate, and every recorded
 * simulation in the project is keyed to the exact output of these functions. If
 * someone swaps sfc32 for a "better" PRNG, this test is what tells them they
 * have just invalidated months of balance data.
 */

const SAVE = 'a1b2c3'

describe('known answers', () => {
  it('pins cyrb128', () => {
    expect(cyrb128('')).toEqual([41608494, 480788319, 2264674419, 2553211394])
    expect(cyrb128('a1b2c3')).toEqual([3449775198, 2118290070, 2055762360, 3377831792])
    expect(cyrb128('teresina')).toEqual([26580253, 1760970363, 1488890168, 836598366])
  })

  it('pins the generator output', () => {
    expect(Rng.fromSeed('kitchen-sink').floats(8)).toEqual([
      0.2989109489135444, 0.6689540597144514, 0.09476409899070859, 0.5012561709154397,
      0.06796301226131618, 0.3407156097237021, 0.71731710084714, 0.9794019313994795,
    ])
  })

  it('pins the seven streams for save a1b2c3, day 0', () => {
    const streams = dayStreams(SAVE, 0)
    const actual = Object.fromEntries(RNG_STREAMS.map((s) => [s, streams[s]!.next()]))
    expect(actual).toEqual({
      weather: 0.6123882608953863,
      catch: 0.0400208740029484,
      events: 0.5904770309571177,
      market: 0.08094595116563141,
      fleet: 0.029934270540252328,
      interlude: 0.29509005998261273,
      npcSails: 0.41584029514342546,
    })
  })
})

describe('cyrb128', () => {
  it('returns four unsigned 32-bit words', () => {
    for (const input of ['', 'a', 'teresina', 'a'.repeat(500), '🌊 mareggiata']) {
      const h = cyrb128(input)
      expect(h).toHaveLength(4)
      for (const word of h) {
        expect(Number.isInteger(word)).toBe(true)
        expect(word).toBeGreaterThanOrEqual(0)
        expect(word).toBeLessThanOrEqual(0xffffffff)
      }
    }
  })

  it('separates its parts so adjacent fields cannot collide', () => {
    // The reason seedLabel inserts colons: plain concatenation would make
    // ("ab","c",1) and ("a","bc",1) the same seed.
    expect(seedLabel(['ab', 'c', 1])).not.toBe(seedLabel(['a', 'bc', 1]))
    expect(cyrb128(seedLabel(['ab', 'c', 1]))).not.toEqual(cyrb128(seedLabel(['a', 'bc', 1])))
  })

  it('spreads similar inputs apart', () => {
    const hashes = [
      'a1b2c3:weather:0',
      'a1b2c4:weather:0',
      'a1b2c3:weather:1',
      'a1b2c3:catch:0',
    ].map((s) => cyrb128(s)[0])
    expect(new Set(hashes).size).toBe(hashes.length)
  })
})

describe('sfc32', () => {
  it('stays inside [0, 1)', () => {
    const gen = sfc32([1, 2, 3, 4])
    for (let i = 0; i < 20_000; i++) {
      const v = sfc32Next(gen)
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })

  it('reads and writes its state in place', () => {
    // The generator must advance the very words getState reports, otherwise
    // save/load resumes on the wrong card and nothing reports an error.
    const gen = sfc32([11, 22, 33, 44])
    const before = [...gen.state]
    sfc32Next(gen)
    expect(gen.state).not.toEqual(before)
    expect(gen.state).toHaveLength(4)
  })

  it('is uniform enough to be usable', () => {
    // Ten equal buckets should each land near a tenth. A generator that fails
    // this would make every probability in the game subtly wrong.
    const rng = Rng.fromSeed('uniformity')
    const buckets = new Array(10).fill(0)
    const n = 100_000
    for (const v of rng.floats(n)) buckets[Math.floor(v * 10)]!++
    for (const count of buckets) {
      expect(count / n).toBeGreaterThan(0.09)
      expect(count / n).toBeLessThan(0.11)
    }
  })

  it('has a mean near a half', () => {
    const rng = Rng.fromSeed('mean')
    const n = 100_000
    const sum = rng.floats(n).reduce((a, b) => a + b, 0)
    expect(sum / n).toBeGreaterThan(0.49)
    expect(sum / n).toBeLessThan(0.51)
  })
})

describe('Rng draw API', () => {
  it('int is half-open and intInclusive is closed', () => {
    const rng = Rng.fromSeed('ints')
    for (let i = 0; i < 500; i++) {
      const halfOpen = rng.int(3, 6)
      expect(halfOpen).toBeGreaterThanOrEqual(3)
      expect(halfOpen).toBeLessThan(6)
    }
    const seen = new Set<number>()
    const closed = Rng.fromSeed('closed')
    for (let i = 0; i < 500; i++) seen.add(closed.intInclusive(1, 3))
    expect([...seen].sort()).toEqual([1, 2, 3])
  })

  it('returns the minimum when the range is empty', () => {
    expect(Rng.fromSeed('empty').int(5, 5)).toBe(5)
    expect(Rng.fromSeed('empty').int(5, 2)).toBe(5)
  })

  it('range stays inside its bounds', () => {
    const rng = Rng.fromSeed('range')
    for (const v of rng.floats(2000).map((f) => 2 + f * 8)) {
      expect(v).toBeGreaterThanOrEqual(2)
      expect(v).toBeLessThan(10)
    }
  })

  it('chance honours the extremes exactly', () => {
    const rng = Rng.fromSeed('chance')
    for (let i = 0; i < 100; i++) {
      expect(rng.chance(0)).toBe(false)
      expect(rng.chance(1)).toBe(true)
    }
    // 30% should land close to 30%.
    const sample = Rng.fromSeed('chance30')
    const hits = sample.floats(20_000).filter((f) => f < 0.3).length
    expect(hits / 20_000).toBeGreaterThan(0.28)
    expect(hits / 20_000).toBeLessThan(0.32)
  })

  it('pick refuses an empty list rather than returning undefined', () => {
    expect(() => Rng.fromSeed('pick').pick([])).toThrow(/empty/)
  })

  it('pick returns every element of a small set', () => {
    const rng = Rng.fromSeed('pick')
    const items = ['a', 'b', 'c', 'd']
    const seen = new Set<string>()
    for (let i = 0; i < 400; i++) seen.add(rng.pick(items))
    expect([...seen].sort()).toEqual([...items].sort())
  })
})

describe('Rng.weighted', () => {
  it('respects the weights', () => {
    // §5.4.2 draws species proportionally to zone, season and bank health.
    const rng = Rng.fromSeed('weighted')
    const species = [{ w: 1 }, { w: 3 }, { w: 6 }]
    const counts = [0, 0, 0]
    const n = 30_000
    for (let i = 0; i < n; i++) {
      const picked = rng.weighted(species, (s) => s.w)
      counts[species.indexOf(picked)]!++
    }
    // 1 : 3 : 6 out of 10.
    expect(counts[0]! / n).toBeCloseTo(0.1, 1)
    expect(counts[1]! / n).toBeCloseTo(0.3, 1)
    expect(counts[2]! / n).toBeCloseTo(0.6, 1)
  })

  it('handles a single weighted item', () => {
    const rng = Rng.fromSeed('single')
    for (let i = 0; i < 50; i++) {
      expect(rng.weighted(['only'], () => 5)).toBe('only')
    }
  })

  it('skips zero-weight items', () => {
    const rng = Rng.fromSeed('zero')
    const items = [
      { id: 'never', w: 0 },
      { id: 'always', w: 1 },
    ]
    for (let i = 0; i < 500; i++) {
      expect(rng.weighted(items, (s) => s.w).id).toBe('always')
    }
  })

  it('rejects a degenerate weight table', () => {
    const rng = Rng.fromSeed('bad-weights')
    expect(() => rng.weighted([{ w: 0 }], (s) => s.w)).toThrow(/zero/)
    expect(() => rng.weighted([], () => 1)).toThrow(/empty/)
    expect(() => rng.weighted([{ w: -1 }], (s) => s.w)).toThrow(/bad weight/)
    expect(() => rng.weighted([{ w: NaN }], (s) => s.w)).toThrow(/bad weight/)
  })
})

describe('Rng.shuffle', () => {
  it('is a permutation and does not mutate the input', () => {
    const rng = Rng.fromSeed('shuffle')
    const input = [1, 2, 3, 4, 5, 6, 7, 8]
    const copy = input.slice()
    const out = rng.shuffle(input)
    expect(input).toEqual(copy)
    expect(out).not.toBe(input)
    expect([...out].sort((a, b) => a - b)).toEqual(input)
  })

  it('actually reorders', () => {
    const input = Array.from({ length: 30 }, (_, i) => i)
    const out = Rng.fromSeed('reorder').shuffle(input)
    expect(out).not.toEqual(input)
  })

  it('handles empty and single-element lists', () => {
    expect(Rng.fromSeed('s').shuffle([])).toEqual([])
    expect(Rng.fromSeed('s').shuffle(['x'])).toEqual(['x'])
  })
})

describe('Rng state and forking', () => {
  it('setState rewinds exactly', () => {
    const rng = Rng.fromSeed('rewind')
    const state = rng.getState()
    rng.floats(20)
    rng.setState(state)
    expect(rng.floats(5)).toEqual(Rng.fromSeed('rewind').floats(5))
  })

  it('setState really reseeds, not just rewinds a prefix', () => {
    // A save restored into a generator that has already run must continue the
    // saved sequence, not the sequence it was on before the restore.
    const rng = Rng.fromSeed('restore')
    const saved = rng.getState()
    const expected = Rng.fromSeed('restore').floats(3)

    rng.floats(500)
    rng.setState(saved)
    expect(rng.floats(3)).toEqual(expected)
  })

  it('fork produces an independent generator', () => {
    const parent = Rng.fromSeed('parent')
    const child = parent.fork('catch')
    expect(child.floats(5)).not.toEqual(parent.floats(5))
    // Same label, same child: forking twice agrees.
    const a = Rng.fromSeed('parent').fork('catch')
    const b = Rng.fromSeed('parent').fork('catch')
    expect(a.floats(5)).toEqual(b.floats(5))
  })

  it('tracks how many numbers it produced without affecting them', () => {
    const rng = Rng.fromSeed('count')
    expect(rng.calls).toBe(0)
    rng.floats(7)
    expect(rng.calls).toBe(7)
    // Counting must not consume randomness.
    expect(rng.next()).toBe(Rng.fromSeed('count').floats(8)[7])
  })
})

describe('stream construction', () => {
  it('createStreams matches the state dayStreams starts from', () => {
    const state = createStreams(SAVE, 2)
    const streams = dayStreams(SAVE, 2)
    for (const s of RNG_STREAMS) {
      expect(state[s]).toEqual(streams[s]!.getState())
    }
  })

  it('exposes exactly the seven streams of §13.5', () => {
    expect([...RNG_STREAMS]).toEqual([
      'weather',
      'catch',
      'events',
      'market',
      'fleet',
      'interlude',
      'npcSails',
    ])
  })

  it('scopedRng works outside the day-scoped streams', () => {
    // An interlude spans years, so it is seeded by label rather than by day.
    expect(scopedRng(SAVE, 'interlude:1948-1952').floats(3)).toEqual(
      scopedRng(SAVE, 'interlude:1948-1952').floats(3),
    )
    expect(scopedRng(SAVE, 'a').floats(3)).not.toEqual(scopedRng(SAVE, 'b').floats(3))
  })
})

describe('calendar constants cross-check', () => {
  // rng.ts hardcodes DAYS_PER_SEASON, WINTER_DAYS and EPOCH_YEAR to stay
  // dependency-free. This test catches drift if balance.json is updated
  // without mirroring the change into rng.ts.
  it('rng.ts constants match balance.json', async () => {
    const balance = await import('../../balance.json')
    const rng = await import('../../src/core/rng.js')

    expect(rng.DAYS_PER_SEASON).toBe(balance.default.season.daysPerSeason)
    expect(rng.WINTER_DAYS).toBe(balance.default.season.winterDays)
    expect(rng.EPOCH_YEAR).toBe(balance.default.season.epochYear)
  })
})
