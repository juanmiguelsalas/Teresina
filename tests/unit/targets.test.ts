/**
 * How §14.3's targets are measured.
 *
 * The band in `balance.json` is half a target; the other half is the function
 * that turns runs into the number the band is compared against. Both halves
 * drifted apart here once already: `cashGapCautiousVsGreedy` sat in
 * `balance.json` with a `max: 0.25`, was listed in the harness as
 * `needsBothBots`, and was then thrown away by a `void` on the grounds that no
 * single-bot sweep could reach it. It reported as neither pass nor fail for the
 * whole life of the file. These are the tests that make that unrepeatable.
 */
import { describe, expect, it } from 'vitest'
import balance from '../../balance.json' with { type: 'json' }
import {
  ERA1_TARGETS,
  judgeSortieLength,
  outOfScopeSorties,
  rate,
  relativeCashGap,
  targetKeys,
  type SortieLengthBand,
} from '../../tools/rules/targets.js'

describe('§14.3: the sortie target is a verdict, not a constant', () => {
  // M1's exit criterion is "§14.3 sortie-length target passes", and the harness
  // used to answer it with `pass: true` written into the verdict — the
  // measurement was printed and the answer was a constant. These are the tests
  // that make the constant impossible to put back: a pure function that can be
  // fed rows which should fail, and told to fail.
  const band = (minRate: number): SortieLengthBand => ({
    blocksMin: 5,
    blocksMax: 8,
    haulsMin: 2,
    haulsMax: 4,
    minRate,
    scope: ['sotto_costa'],
  })
  const sortie = (blocks: number, hauls: number, zone = 'sotto_costa') => ({ blocks, hauls, zone })
  const allInBand = Array.from({ length: 10 }, () => sortie(6, 3))

  it('passes when the sorties are in band', () => {
    for (const v of judgeSortieLength(allInBand, band(0.9))) {
      expect(v.measured, v.name).toBe(1)
      expect(v.pass, v.name).toBe(true)
    }
  })

  it('fails when they are not, instead of reporting what it always reported', () => {
    const allOutOfBand = Array.from({ length: 10 }, () => sortie(14, 9))
    for (const v of judgeSortieLength(allOutOfBand, band(0.9))) {
      expect(v.measured, v.name).toBe(0)
      expect(v.pass, v.name).toBe(false)
    }
  })

  // Blocks and hauls fail for opposite reasons in the real table — the close
  // water runs long and over-fishes, the far ground never fills a hold — so a
  // combined verdict would let one half hide behind the other.
  it('judges the two halves separately', () => {
    const [blocks, hauls] = judgeSortieLength(
      Array.from({ length: 10 }, () => sortie(6, 9)),
      band(0.9),
    )
    expect(blocks?.pass, 'blocks are in band').toBe(true)
    expect(hauls?.pass, 'hauls are not').toBe(false)
  })

  it('reads the required share from the band rather than assuming one', () => {
    const rows = Array.from({ length: 10 }, (_, i) => sortie(6, i < 5 ? 3 : 9))
    const [blocks, hauls] = judgeSortieLength(rows, band(0.5))
    expect(blocks?.measured).toBe(1)
    expect(blocks?.pass).toBe(true)
    expect(hauls?.measured).toBe(0.5)
    expect(hauls?.pass, 'exactly at the required share').toBe(true)
    expect(judgeSortieLength(rows, band(0.9))[1]?.pass, 'below the required share').toBe(false)
  })

  // §14.3 states a range and no percentage, so the share is a decision recorded
  // in `balance.json`. It must at least be a rate, or a 90 would read as 9000%
  // and pass everything — the same unfalsifiable verdict, one layer down.
  it('stores the required share as a share', () => {
    const minRate = balance.targets.sortieLength.minRate
    expect(
      minRate,
      'the guide gives no percentage; the file must decide one',
    ).toBeGreaterThanOrEqual(0)
    expect(minRate).toBeLessThanOrEqual(1)
  })

  it('reports nothing for no sorties, rather than a rate of zero', () => {
    expect(judgeSortieLength([], band(0.9))).toEqual([])
  })

  // The decision this row turned on. §14.3's band describes a sortie to
  // `sotto_costa` and nothing else — `mezzo` averages 0.70 hauls and `largo`
  // 0.00, because §5.3.3 charges the crossing in blocks and a day is eight of
  // them — so pooling the three waters measured 73.1% / 36.6% against a band
  // the close water meets at 94.6% / 85.6%. A rate averaged over three
  // different shapes is not a sortie length.
  it('measures the band only on the water the band describes', () => {
    const rows = [
      ...Array.from({ length: 10 }, () => sortie(6, 3, 'sotto_costa')),
      // Ten perfect sorties on water the band was never about. If these were
      // pooled in they would not change the verdict here, and that is exactly
      // the point: they must not be able to.
      ...Array.from({ length: 10 }, () => sortie(6, 3, 'largo')),
    ]
    const [blocks, hauls] = judgeSortieLength(rows, band(0.9))
    expect(blocks?.total, 'the out-of-scope sorties were counted').toBe(10)
    expect(hauls?.total).toBe(10)
    expect(hauls?.measured).toBe(1)
  })

  it('fails on the close water when the close water is out of band', () => {
    // The scope must not be a filter that rescues the target. If every
    // `sotto_costa` sortie is 14 blocks the verdict is a failure, and dropping
    // the far water cannot change that.
    const rows = Array.from({ length: 10 }, () => sortie(14, 9))
    for (const v of judgeSortieLength(rows, band(0.9))) {
      expect(v.measured, v.name).toBe(0)
      expect(v.pass, v.name).toBe(false)
    }
  })

  it('reports the water it left out, rather than dropping it', () => {
    const rows = [
      ...Array.from({ length: 10 }, () => sortie(6, 3, 'sotto_costa')),
      ...Array.from({ length: 10 }, () => sortie(9, 0, 'largo')),
    ]
    const out = outOfScopeSorties(rows, band(0.9))
    expect(out).toHaveLength(2)
    // `largo` at 9 blocks and 0 hauls is out of the band on both edges, and
    // that is a fact about `largo` rather than about the target — so the
    // figure is reported and the verdict is left to the reader.
    expect(out[0]?.measured).toBe(0)
    expect(out[1]?.measured).toBe(0)
    expect(out[0]?.total).toBe(10)
  })

  it('has no out-of-scope rows when the scope is the whole sweep', () => {
    const rows = Array.from({ length: 4 }, () => sortie(6, 3, 'sotto_costa'))
    expect(outOfScopeSorties(rows, band(0.9))).toEqual([])
  })

  // `scope` is the decision, and a decision that is not in the file is one
  // nobody can see or move. §14.3 names no zone, so this is ours to own.
  it('names the water it measures, in the file', () => {
    const scope = balance.targets.sortieLength.scope
    expect(Array.isArray(scope)).toBe(true)
    expect(scope.length, 'the target measures no water at all').toBeGreaterThan(0)
    expect(scope).toContain('sotto_costa')
  })
})

describe('§14.3: every target in balance.json is a target the harness judges', () => {
  // The promise. A band nobody computes is worse than no band: `rules:check`
  // validates it, `BALANCE_LOG.md` cites it, and it looks measured.
  it('lists every Era I target the balance declares', () => {
    const declared = targetKeys(balance.targets.era1).sort()
    const judged = ERA1_TARGETS.map((t) => t.key).sort()
    expect(judged, 'a target in balance.json that no sweep can judge').toEqual(declared)
  })

  it('judges no target the balance does not declare', () => {
    const declared = new Set(targetKeys(balance.targets.era1))
    for (const spec of ERA1_TARGETS) {
      expect(declared.has(spec.key), `${spec.key} is judged but not in balance.json`).toBe(true)
    }
  })

  // `$hiNote` lives inside `targets.era1` because that is where its number is.
  // Reading it as a target would make the file's own reasoning an error.
  it('does not mistake a comment key for a target', () => {
    expect(Object.keys(balance.targets.era1).some((k) => k.startsWith('$'))).toBe(true)
    expect(targetKeys(balance.targets.era1).some((k) => k.startsWith('$'))).toBe(false)
  })

  it('names real bots, and a bot that exists', () => {
    for (const spec of ERA1_TARGETS) {
      expect(spec.bots.length, `${spec.key} names no bot`).toBeGreaterThan(0)
      expect(spec.metric, `${spec.key} has no §14.3 wording`).not.toBe('')
      for (const bot of spec.bots) {
        expect(bot, `${spec.key} names an unknown bot`).toMatch(
          /^(cautious|greedy|traditionalist|random|pro)$/,
        )
      }
    }
  })

  // §14.3's cash gap is the only target that needs two cells at once, and it is
  // the reason `--bot=all` exists. If a second target ever needs two bots, the
  // single-bot path has to say so — which it does, per target, rather than
  // passing the unrun one quietly.
  it('needs more than one bot only where the guide names more than one', () => {
    const multi = ERA1_TARGETS.filter((t) => t.bots.length > 1)
    expect(multi.map((t) => t.key)).toEqual([
      'cashGapCautiousVsGreedy',
      'traditionalistHiVsGreedyHi',
    ])
  })

  // Three of §14.3's Era I bands are rates and one is HI points. The validator
  // reads this: it caught `min: 40` as an out-of-range rate the moment the HI
  // target was transcribed, which was the check guessing rather than the number
  // being wrong.
  it('declares the unit each band is counted in', () => {
    for (const spec of ERA1_TARGETS) {
      expect(['rate', 'points'], `${spec.key} unit`).toContain(spec.unit)
    }
    const byUnit = (unit: string) => ERA1_TARGETS.filter((t) => t.unit === unit).map((t) => t.key)
    expect(byUnit('points')).toEqual(['traditionalistHiVsGreedyHi'])
    expect(byUnit('rate')).toHaveLength(3)
  })
})

describe('relativeCashGap: "no dominant strategy"', () => {
  it('is zero when the two strategies end on the same purse', () => {
    expect(relativeCashGap(40, 40)).toBe(0)
  })

  // Symmetric on purpose. A target about dominance cannot depend on which bot
  // happened to be named first: 44 against 30 is the same finding either way
  // round, and an asymmetric measure would let the argument disappear by
  // swapping two argument names.
  it('does not care which bot is richer', () => {
    expect(relativeCashGap(44.26, 29.98)).toBe(relativeCashGap(29.98, 44.26))
  })

  it('measures the poorer purse against the richer one, not against a fixed scale', () => {
    // 25 coins is half of 50 and a hundredth of 2500. As a difference it is the
    // same number in both worlds and means opposite things.
    expect(relativeCashGap(50, 25)).toBe(0.5)
    expect(relativeCashGap(2500, 2475)).toBeCloseTo(0.01, 10)
  })

  it('is the number the band is written against', () => {
    // 0.25 is where §14.3 puts the line, so a purse pair that lands exactly on
    // it has to measure exactly on it, or the band means something adjacent.
    const max = balance.targets.era1.cashGapCautiousVsGreedy.max
    expect(max, 'the band is optional and this test is about it').toBe(0.25)
    expect(relativeCashGap(40, 30)).toBe(0.25)
    expect(relativeCashGap(40, 29.9)).toBeGreaterThan(max!)
    expect(relativeCashGap(40, 30.1)).toBeLessThan(max!)
  })

  it('is bounded, and does not divide by zero on the runs that failed hardest', () => {
    const pairs: Array<[number, number]> = [
      [0, 0],
      [0, 50],
      [50, 0],
      [1e6, 1],
    ]
    for (const [a, b] of pairs) {
      const gap = relativeCashGap(a, b)
      expect(Number.isFinite(gap), `${a} vs ${b}`).toBe(true)
      expect(gap, `${a} vs ${b}`).toBeGreaterThanOrEqual(0)
      expect(gap, `${a} vs ${b}`).toBeLessThanOrEqual(1)
    }
    // Past 1, and legitimately: the worse bot did not merely end poorer, it
    // ended owing. Cash floors at 0 in the rules, so a family cannot go
    // negative, but the measure is a ratio and a ratio is not obliged to stay
    // under one — clamping it would report "worse than possible" as "exactly
    // impossible", and the band would still fail either way.
    expect(relativeCashGap(-10, 50)).toBeCloseTo(1.2, 10)
    // Two families with nothing are equally poor; dividing by their nothing
    // would be the harness inventing a verdict on the worst runs in the set.
    expect(relativeCashGap(0, 0)).toBe(0)
  })

  // The reading the target depends on: a fixed 25-coin shortfall is half of a
  // 50-coin purse and almost the whole of a 2500-coin one. The gap asks what
  // share of the winner's position the loser could have had, so it must widen
  // as the winner pulls ahead — and it is this, not the raw difference, that
  // makes a band of 0.25 mean "no dominant strategy".
  it('grows as one strategy pulls away from the other', () => {
    const purses = [25, 50, 75, 90, 100]
    const gaps = purses.map((rich) => relativeCashGap(rich, 25))
    for (let i = 1; i < gaps.length; i++) {
      expect(gaps[i]!, `richer purse ${purses[i]}`).toBeGreaterThan(gaps[i - 1]!)
    }
    expect(gaps[0]).toBe(0)
    expect(gaps[1]).toBe(0.5)
    expect(gaps[2]).toBeCloseTo(2 / 3, 10)
    expect(gaps[3]).toBeCloseTo(0.722222222, 8)
    expect(gaps[4]).toBe(0.75)
  })
})

describe('rate', () => {
  it('is a proportion of the runs it was given', () => {
    const rows = [true, false, true, true]
    expect(rate(rows, Boolean)).toBe(0.75)
  })

  it('is zero on no runs, not NaN', () => {
    // A sweep pointed at the wrong cell used to reach this as 0/0, and a NaN
    // in a band comparison is a silent pass on both sides of the assertion.
    expect(rate([], Boolean)).toBe(0)
  })
})
