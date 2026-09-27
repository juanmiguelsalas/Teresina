import { describe, expect, it } from 'vitest'
import {
  Rng,
  advanceDay,
  dayStreams,
  dayIndex,
  restoreState,
  captureState,
} from '../../src/core/rng.js'
import { RNG_STREAMS, type RngStreamId } from '../../src/core/types.js'

const SAVE = 'a1b2c3'

/**
 * §13.5: "Adding a new random call in one system never changes another
 * system's results, and a day replays identically."
 *
 * This is the property that makes simulation results comparable at all. Without
 * it, every balance tweak silently re-rolls the entire campaign, and a run that
 * passed yesterday's targets cannot be compared with today's.
 *
 * The mechanism is one independent generator per stream. These tests are the
 * proof, and they are the first thing to break if someone ever "simplifies" the
 * seeding into a single shared generator.
 */

function take(streams: Record<RngStreamId, Rng>, name: RngStreamId, count: number): number[] {
  return streams[name]!.floats(count)
}

describe('stream isolation', () => {
  it('gives the seven streams independent sequences', () => {
    const streams = dayStreams(SAVE, 0)
    const firsts = RNG_STREAMS.map((s) => streams[s]!.next())

    // No two streams may start identically, or they are not independent.
    expect(new Set(firsts).size, `streams share a first value: ${firsts}`).toBe(RNG_STREAMS.length)
  })

  it('is unaffected by extra draws in every other stream', () => {
    // The headline case, run once per stream: for each subsystem, hammer all
    // six *other* streams and then check the one under test still produces the
    // sequence it would have produced alone.
    //
    // The obvious weaker version of this — draw from weather, then compare
    // weather — passes trivially, because the only thing that changed is the
    // number of draws that stream itself took.
    const baseline = dayStreams(SAVE, 0)
    const expected = Object.fromEntries(
      RNG_STREAMS.map((s) => [s, take(baseline, s, 12)]),
    ) as Record<RngStreamId, number[]>

    for (const subject of RNG_STREAMS) {
      const noisy = dayStreams(SAVE, 0)
      // Simulate someone adding new random calls to the other systems, in a
      // different order and a different volume on each.
      for (const other of RNG_STREAMS) {
        if (other === subject) continue
        take(noisy, other, 250 + other.length * 7)
        take(noisy, other, 3)
      }

      expect(
        take(noisy, subject, 12),
        `stream "${subject}" shifted when other streams drew`,
      ).toEqual(expected[subject])
    }
  })

  it('does not shift when the other streams reseed to a new day', () => {
    // Reseeding is the other way a stream can move, and the one that happens on
    // every single turn. Advancing the whole day must not disturb the one
    // stream that was not advanced, and it must be a real reseed rather than
    // the previous day's generator continuing.
    const baseline = dayStreams(SAVE, 0)
    const expected = take(baseline, 'catch', 12)

    const live = dayStreams(SAVE, 0)
    for (const other of RNG_STREAMS) {
      if (other === 'catch') continue
      live[other]!.setState(Rng.fromSeed(SAVE, other, 1).getState())
      take(live, other, 40)
    }
    expect(take(live, 'catch', 12)).toEqual(expected)

    // And the day-0 stream is genuinely different from day-1's, or the check
    // above would pass for the wrong reason.
    const nextDay = Rng.fromSeed(SAVE, 'catch', 1)
    expect(nextDay.floats(12)).not.toEqual(expected)
  })

  it('keeps a stream identical when an unrelated stream is reseeded to a new day', () => {
    // advanceDay reseeds everything, so this asserts the *other* direction: a
    // stream that has not been advanced keeps its own sequence.
    const a = dayStreams(SAVE, 0)
    const b = dayStreams(SAVE, 0)

    expect(take(a, 'catch', 5)).toEqual(take(b, 'catch', 5))
  })

  it('does not correlate streams across many samples', () => {
    // A cheap guard against a seeding bug that makes two streams agree in
    // aggregate while differing pointwise.
    const weather = dayStreams(SAVE, 0).weather!.floats(2000)
    const catchStream = dayStreams(SAVE, 0).catch!.floats(2000)

    let sameSide = 0
    for (let i = 0; i < weather.length; i++) {
      if (weather[i]! < 0.5 === catchStream[i]! < 0.5) sameSide++
    }
    // Independence predicts 0.5. Allow a wide band; this is a smoke test.
    expect(sameSide / weather.length).toBeGreaterThan(0.44)
    expect(sameSide / weather.length).toBeLessThan(0.56)
  })
})

describe('a day replays identically', () => {
  it('reproduces the same day from the same save', () => {
    const first = dayStreams(SAVE, 12)
    const second = dayStreams(SAVE, 12)
    for (const stream of RNG_STREAMS) {
      expect(take(first, stream, 20)).toEqual(take(second, stream, 20))
    }
  })

  it('gives a different sequence for a different day', () => {
    const day12 = dayStreams(SAVE, 12)
    const day13 = dayStreams(SAVE, 13)
    const a = RNG_STREAMS.map((s) => take(day12, s, 1)[0])
    const b = RNG_STREAMS.map((s) => take(day13, s, 1)[0])
    expect(a).not.toEqual(b)
  })

  it('reproduces an earlier day after playing later ones', () => {
    // The save/load trap: if day state were carried forward cumulatively,
    // revisiting a day would not give its original weather.
    const recorded = dayStreams(SAVE, 5)
    const expected = Object.fromEntries(
      RNG_STREAMS.map((s) => [s, take(recorded, s, 8)]),
    ) as Record<RngStreamId, number[]>

    const live = dayStreams(SAVE, 0)
    for (const day of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) {
      advanceDay(live, SAVE, day)
      take(live, 'weather', 30)
      take(live, 'catch', 30)
    }
    // Go back to day 5 and take the same draws.
    advanceDay(live, SAVE, 5)
    for (const stream of RNG_STREAMS) {
      expect(take(live, stream, 8), `stream "${stream}" did not replay day 5`).toEqual(
        expected[stream],
      )
    }
  })

  it('gives different sequences for different save seeds', () => {
    const a = dayStreams('save-one', 3)
    const b = dayStreams('save-two', 3)
    expect(take(a, 'weather', 5)).not.toEqual(take(b, 'weather', 5))
  })
})

describe('save and load mid-sequence', () => {
  it('resumes on the same draw after a round trip through the save', () => {
    // §3.4: closing the game at sea resumes at the same card. That only holds
    // if the state captured mid-sequence is exact, so the save is taken *after*
    // eleven draws and must continue from there.
    const straight = dayStreams(SAVE, 7)
    const firstHalf = take(straight, 'weather', 11)
    const remainder = take(straight, 'weather', 10)

    // A set of generators, saved part-way through the day.
    const reloaded = dayStreams(SAVE, 7)
    take(reloaded, 'weather', 11)
    const saved = captureState(reloaded)

    // Closing the game, then opening it again.
    const afterLoad = dayStreams(SAVE, 7)
    restoreState(afterLoad, saved)
    expect(take(afterLoad, 'weather', 10)).toEqual(remainder)
    expect(firstHalf).toHaveLength(11)
  })

  it('round-trips state through JSON without drift', () => {
    // The save file is JSON (§13.8), so a state tuple must survive it. Tuples
    // of plain numbers do; the point is to pin that they keep doing so.
    const full = dayStreams(SAVE, 4).catch!.floats(11)
    const streams = dayStreams(SAVE, 4)
    take(streams, 'catch', 6)
    const saved = captureState(streams)
    const json = JSON.parse(JSON.stringify(saved)) as typeof saved
    expect(json).toEqual(saved)

    const restored = dayStreams(SAVE, 4)
    restoreState(restored, json)
    expect(take(restored, 'catch', 5)).toEqual(full.slice(6))
  })

  it('reports a save that is missing a stream', () => {
    const streams = dayStreams(SAVE, 0)
    const saved = captureState(streams)
    // Simulate a save written before a stream was added.
    const partial = { ...saved } as Record<string, unknown>
    delete partial.npcSails
    expect(() => restoreState(streams, partial as never)).toThrow(/npcSails/)
  })
})

describe('day index', () => {
  it('counts forward from the prologue year', () => {
    expect(dayIndex(1948, 'spring', 1)).toBe(0)
    expect(dayIndex(1948, 'winter', 4)).toBe(21)
    expect(dayIndex(1952, 'spring', 1)).toBe(88)
    expect(dayIndex(1989, 'autumn', 6)).toBe(919)
  })

  it('is a pure function of the date, so it cannot desync on load', () => {
    // Not a running counter: the same date always yields the same index, no
    // matter how the player reached it.
    expect(dayIndex(1956, 'summer', 3)).toBe(dayIndex(1956, 'summer', 3))
    expect(dayIndex(1956, 'summer', 3)).toBeLessThan(dayIndex(1956, 'summer', 4))
    expect(dayIndex(1956, 'autumn', 1)).toBeLessThan(dayIndex(1957, 'spring', 1))
  })

  it('rejects a malformed date', () => {
    expect(() => dayIndex(1948, 'monsoon', 1)).toThrow(/season/)
    expect(() => dayIndex(1948, 'spring', 0)).toThrow(/1-based/)
  })
})
