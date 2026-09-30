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
import { execFileSync } from 'node:child_process'
import balance from '../../balance.json' with { type: 'json' }
import {
  ERA1_TARGETS,
  ERA2_TARGETS,
  ERA3_TARGETS,
  ERA4_TARGETS,
  ERA_LABELS,
  ERA_TABLES,
  ERA_TARGETS,
  familySpread,
  judgeSortieLength,
  outOfScopeSorties,
  rate,
  relativeCashGap,
  targetKeys,
  type FamilyReading,
  type SortieLengthBand,
} from '../../tools/rules/targets.js'
import { BOT_IDS, PROFILES } from '../../src/core/campaign/bots.js'
import { eraChapterYears, eraEndYear, eraSpanYears } from '../../src/core/balance.js'
import { playCampaign } from '../../src/core/campaign/campaign.js'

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
  it('lists every target the balance declares, in every era', () => {
    for (const [era, specs] of Object.entries(ERA_TARGETS)) {
      const table = (balance.targets as unknown as Record<string, Record<string, unknown>>)[
        ERA_TABLES[era]!
      ]!
      const declared = targetKeys(table).sort()
      const judged = specs.map((t) => t.key).sort()
      expect(judged, `a target in balance.targets.${era} that no sweep can judge`).toEqual(declared)
    }
  })

  it('judges no target the balance does not declare', () => {
    for (const [era, specs] of Object.entries(ERA_TARGETS)) {
      const table = (balance.targets as unknown as Record<string, Record<string, unknown>>)[
        ERA_TABLES[era]!
      ]!
      const declared = new Set(targetKeys(table))
      for (const spec of specs) {
        expect(
          declared.has(spec.key),
          `${spec.key} is judged but not in balance.targets.${era}`,
        ).toBe(true)
      }
    }
  })

  // §14.3 gives Era I four rows, Era II one, Era III two and Era IV three, and
  // the harness judges whichever era the sweep ended in. An era in
  // `ERA_TARGETS` with no rows in the balance is a band that exists only in
  // code; an era in the balance with no list is a band nobody computes.
  it('covers exactly the eras §14.3 gives rows to', () => {
    expect(Object.keys(ERA_TARGETS).sort()).toEqual(['e1', 'e2', 'e3', 'e4'])
    expect(ERA1_TARGETS).toHaveLength(4)
    expect(ERA2_TARGETS).toHaveLength(1)
    expect(ERA3_TARGETS).toHaveLength(2)
    expect(ERA4_TARGETS).toHaveLength(3)
  })

  // `$hiNote` lives inside `targets.era1` because that is where its number is.
  // Reading it as a target would make the file's own reasoning an error.
  it('does not mistake a comment key for a target', () => {
    for (const era of Object.values(ERA_TABLES)) {
      const table = (balance.targets as unknown as Record<string, Record<string, unknown>>)[era]!
      expect(
        Object.keys(table).some((k) => k.startsWith('$')),
        `${era} has no reasoning beside its numbers`,
      ).toBe(true)
      expect(
        targetKeys(table).some((k) => k.startsWith('$')),
        `${era} reads a $note as a target`,
      ).toBe(false)
    }
  })

  it('names real bots, and a bot that exists', () => {
    for (const [era, specs] of Object.entries(ERA_TARGETS)) {
      for (const spec of specs) {
        expect(spec.bots.length, `${era} ${spec.key} names no bot`).toBeGreaterThan(0)
        expect(spec.metric, `${era} ${spec.key} has no §14.3 wording`).not.toBe('')
        for (const bot of spec.bots) {
          expect(bot, `${era} ${spec.key} names an unknown bot`).toMatch(
            /^(cautious|greedy|traditionalist|random|pro)$/,
          )
        }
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
  // being wrong. Era III adds a third unit — §5.5.2's bank health, 0-100 — and
  // guessing "rate" for it would have rejected `min: 30` the same way. Era IV's
  // income row adds a fourth: a ratio of two bots' incomes, whose measured band
  // is 1.08-1.18, so guessing "rate" for it would have rejected the very row
  // the measurement produced.
  it('declares the unit each band is counted in', () => {
    for (const [era, specs] of Object.entries(ERA_TARGETS)) {
      for (const spec of specs) {
        expect(['rate', 'points', 'health', 'ratio'], `${era} ${spec.key} unit`).toContain(
          spec.unit,
        )
      }
    }
    const byUnit = (unit: string) => ERA1_TARGETS.filter((t) => t.unit === unit).map((t) => t.key)
    expect(byUnit('points')).toEqual(['traditionalistHiVsGreedyHi'])
    expect(byUnit('rate')).toHaveLength(3)
    // Both Era III rows are bank health, and a band of 30-60 read as a rate
    // would be 3000-6000%.
    expect(ERA3_TARGETS.map((t) => t.unit)).toEqual(['health', 'health'])
    // The income row is the only ratio in the guide, and it is the only band
    // allowed to sit above 1 — one boat earning more than another is the
    // finding, not a validator error.
    expect(ERA4_TARGETS.filter((t) => t.unit === 'ratio').map((t) => t.key)).toEqual([
      'cautiousIncomeVsGreedy',
    ])
  })

  // A verdict sits beside `· §14.3: 70-85% of runs` and is the one line a reader
  // compares against the guide's table, so it takes the guide's spelling of the
  // era rather than the harness's id. Every era with rows needs a label, or the
  // fallback prints the id and nobody notices.
  it("labels every era that has rows, the way §14.3's table does", () => {
    for (const era of Object.keys(ERA_TARGETS)) {
      expect(ERA_LABELS[era], `${era} has no §14.3 label`).toBeDefined()
      expect(ERA_LABELS[era], `${era} is labelled with an id`).not.toBe(era)
    }
    expect(Object.keys(ERA_TARGETS).map((e) => ERA_LABELS[e])).toEqual([
      'Era I',
      'Era II',
      'Era III',
      'Era IV',
    ])
    // And the table each era reads its numbers from is not the id: looking up
    // `balance.targets.e1` finds nothing, which is a check that validates
    // nothing and says ok.
    expect(Object.keys(ERA_TARGETS).map((e) => ERA_TABLES[e])).toEqual([
      'era1',
      'era2',
      'era3',
      'era4',
    ])
    for (const table of Object.values(ERA_TABLES)) {
      expect(
        balance.targets[table as keyof typeof balance.targets],
        `balance.targets.${table} does not exist`,
      ).toBeDefined()
    }
  })

  // The Era III rows are about the sea and not about one policy, so they pool
  // every cell. A row naming one bot would silently measure a different thing
  // from the one the guide's table names, which names no bot at all.
  it('reads the Era III rows over every cell, and the named ones over one', () => {
    for (const spec of ERA3_TARGETS) {
      expect([...spec.bots].sort(), `${spec.key} is not pooled over every bot`).toEqual(
        [...BOT_IDS].sort(),
      )
    }
    for (const spec of ERA2_TARGETS) {
      expect(spec.bots, `${spec.key} should be about the cautious family`).toEqual(['cautious'])
    }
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
    // The measured reading, spelled as the purses the harness reports: 120.5
    // against 104.2 is 13.5%, which is what the row is judged on.
    expect(relativeCashGap(120.5, 104.2)).toBeCloseTo(0.135, 3)
  })

  it('is the number the band is written against', () => {
    // 0.135 is where §14.3's row now measures, so a purse pair that lands
    // exactly on it has to measure exactly on it, or the band means something
    // adjacent. The band is the guide's own ceiling and nothing else: the row
    // was two-sided for part of this work and the floor it proposed did not
    // survive a 10,000-seed pool, where one family of ten reads 2.6%.
    const band = balance.targets.era1.cashGapCautiousVsGreedy as {
      min?: number
      max?: number
    }
    expect(band.min, 'the ceiling is the whole band and this test is about it').toBeUndefined()
    expect(band.max, 'the band is optional and this test is about it').toBe(0.25)
    // 40 against 30 is a quarter of the richer purse: on the ceiling, and a
    // careful family that out-earned a reckless one measures 0, which is the
    // same pass.
    expect(relativeCashGap(40, 30)).toBe(0.25)
    expect(relativeCashGap(40, 30)).toBeLessThanOrEqual(band.max!)
    expect(relativeCashGap(40, 40)).toBe(0)
    // 40 against 34.6 is the measured 13.5%, and 40 against 20 is a 50% gap:
    // one strategy beating the other outright, which is what the guide's
    // parenthetical names.
    expect(relativeCashGap(40, 34.6)).toBeCloseTo(0.135, 3)
    expect(relativeCashGap(40, 20)).toBe(0.5)
    expect(relativeCashGap(40, 20)).toBeGreaterThan(band.max!)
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

// §14.4 reads a band over 10,000 seeds, and a single seed base is not that. The
// harness used to report one pooled reading and call it the measurement; these
// are the tests that make the range the thing a band is compared against.
describe('§14.4: a band read per seed family', () => {
  const spreadOf = (values: number[]): FamilyReading[] =>
    values.map((value, i) => ({ family: `f${i}`, value }))

  it('refuses to call one family a spread', () => {
    // A range whose two ends are the same number is a single reading wearing a
    // range's clothes, and printing one would make a 200-run cell look like the
    // evidence §14.4 asks for.
    expect(familySpread(spreadOf([0.83]), 0.7, 0.85)).toBeUndefined()
    expect(familySpread([], 0.7, 0.85)).toBeUndefined()
  })

  it('reports the range and how many families hold the band on their own', () => {
    const s = familySpread(spreadOf([0.83, 0.79, 0.88, 0.81]), 0.7, 0.85)!
    expect(s.min).toBe(0.79)
    expect(s.max).toBe(0.88)
    // 0.88 is over the ceiling, so the pooled reading can sit inside the band
    // while one family in four does not. That is the case this exists for.
    expect(s.inBand).toBe(3)
    expect(s.total).toBe(4)
    expect(s.readings.map((r) => r.family)).toEqual(['f0', 'f1', 'f2', 'f3'])
  })

  // The pooled reading is a mean over families, so it can pass while the band
  // holds nowhere. If a spread could not be that bad, nothing would read it.
  it('says so when the band holds on the average and on no family', () => {
    const s = familySpread(spreadOf([0.88, 0.9, 0.86]), 0.7, 0.85)!
    expect(s.inBand).toBe(0)
    expect(s.overshoot).toBeGreaterThan(0)
  })

  // A range on its own is not a verdict: 0.70-0.88 around a 15-point band is
  // three bands wide and alarming, and the same range inside a band five
  // times that wide is noise. The overshoot is measured in band widths so the
  // two can be read on one scale.
  it('measures the overshoot in band widths, so bands are comparable', () => {
    const narrow = familySpread(spreadOf([0.88, 0.9]), 0.7, 0.85)!
    expect(narrow.overshoot).toBeCloseTo((0.9 - 0.85) / 0.15, 10)
    const wide = familySpread(spreadOf([0.88, 0.9]), 0.1, 1.0)!
    expect(wide.overshoot).toBe(0)
    expect(wide.inBand).toBe(2)
  })

  it('reads a one-sided band against the edge it fails, not against a width of zero', () => {
    // `cashGapCautiousVsGreedy` is a `max` with no `min` (§14.3's own "< 25%")
    // and `traditionalistHiVsGreedyHi` is a `min` with no `max` (40). Dividing by
    // a width of zero here would report Infinity for the two tightest targets in
    // the table, which is the one thing a spread must not do. The cash-gap row
    // was two-sided for part of this work and the floor did not survive a
    // 10,000-seed pool, so the one-sided arithmetic is back on the row it was
    // written for.
    const gap = familySpread(spreadOf([0.42, 0.31, 0.22]), undefined, 0.25)!
    expect(gap.inBand, '0.22 is the only reading under the ceiling').toBe(1)
    expect(gap.overshoot).toBeCloseTo((0.42 - 0.25) / 0.25, 10)
    const hi = familySpread(spreadOf([55, 61, 44]), 40, undefined)!
    expect(hi.inBand).toBe(3)
    expect(hi.overshoot).toBe(0)
    const hiLow = familySpread(spreadOf([55, 31, 44]), 40, undefined)!
    expect(hiLow.inBand).toBe(2)
    expect(hiLow.overshoot).toBeCloseTo((40 - 31) / 40, 10)
  })

  // The bands the spread is compared against are §14.3's, read from the file
  // rather than retyped, so a band that moves and a spread measured against the
  // old edge cannot disagree.
  it('is read against the bands balance.json actually carries', () => {
    const era1 = balance.targets.era1 as unknown as Record<
      string,
      { min?: number; max?: number } | undefined
    >
    // The note row, back where §14.3 put it: 70-85%. The reading below is chosen
    // to be decided by the edge that is actually there — 68% is outside the row
    // and would have been inside the 58-72% the yard rewrite banded it at.
    expect(era1.cautiousPaysAllNotes).toMatchObject({ min: 0.7, max: 0.85 })
    const s = familySpread(
      spreadOf([0.68, 0.78]),
      era1.cautiousPaysAllNotes!.min,
      era1.cautiousPaysAllNotes!.max,
    )!
    expect(s.inBand).toBe(1)
  })
})

// The spread above is arithmetic on readings the harness supplies, and nothing
// checks that the harness supplies them. `--families` is a flag on a script that
// runs on import, so the only way to know the rows are actually tagged with the
// family they were drawn from is to run it.
describe('the harness, end to end', () => {
  const run = (args: string[]): string =>
    execFileSync('npx', ['tsx', 'tools/rules/simulate.ts', ...args], {
      encoding: 'utf8',
      timeout: 120_000,
    })

  it('says nothing about a spread it did not measure', () => {
    // One family is one reading. Printing a range there would be inventing
    // evidence, and this is the flag combination every measurement in the log
    // was taken with, so it has to stay quiet.
    const out = run(['--era=e1', '--bot=cautious', '--runs=2'])
    expect(out).toContain('§14.3 targets')
    expect(out).not.toContain('seed-family spread')
    expect(out).not.toContain('families in band')
  })

  it('runs one family when the flag is a typo rather than none', () => {
    // `Number('nope')` is NaN, and `Array.from({ length: NaN })` is an empty
    // list: a sweep that printed a header, a table of zeros and a verdict read
    // off nothing at all. A typo has to cost the reader the flag, not the run.
    const out = run(['--era=e1', '--bot=cautious', '--families=nope', '--runs=1'])
    expect(out).toContain('1 runs per cell')
    expect(out).not.toContain('seed-family spread')
  })

  it('reports the range and the families in band when it runs more than one', () => {
    const out = run(['--era=e1', '--bot=cautious', '--families=3', '--runs=2'])
    expect(out).toContain('3 seed families')
    expect(out).toContain('§14.4 seed-family spread')
    expect(out).toMatch(/Era I cautiousPaysAllNotes\s+\d+\.\d%.*3/)
    // The spread is the same verdict, read again, so a target that could not be
    // reached says so rather than growing a range out of nothing.
    expect(out).not.toMatch(/cashGapCautiousVsGreedy\s+\d+\.\d%/)
  })

  // A sweep that ends in an era §14.3 gives rows to has to judge them. Before
  // this, `--era=e2` and `--era=e3` printed the heading "§14.3 targets" and
  // nothing under it: the judge only knew about Era I, so the Era II and III
  // rows were in neither the harness nor the file, and a target nobody computes
  // looks exactly like a target that passes.
  it('judges the rows of whichever era the sweep ended in', () => {
    const e1 = run(['--era=e1', '--bot=cautious', '--runs=2'])
    expect(e1).toContain('Era I cautiousPaysAllNotes')
    expect(e1).not.toContain('Era II')
    const e2 = run(['--era=e2', '--bot=cautious', '--runs=2'])
    expect(e2).toContain('Era II cautiousRepaysEngineLoan')
    expect(e2).not.toContain('Era I cautiousPaysAllNotes')
    const e3 = run(['--era=e3', '--bot=all', '--runs=2'])
    expect(e3).toContain('Era III offshoreBankDefaultFleet')
    expect(e3).toContain('Era III offshoreBankWithPractice')
  })

  // The Era III rows need every cell, and say so rather than judging a pool of
  // one: "default fleet" is about the sea, not about one policy.
  it('says what the Era III rows still need instead of judging one cell', () => {
    const out = run(['--era=e3', '--bot=cautious', '--runs=2'])
    expect(out).toContain('not run — needs 5 cells')
  })

  // §5.5.3's gate is a count the campaign has to carry, because §14.3's Era III
  // row is a claim about a whole era. Nothing else in the harness reads it, so
  // without this the flag could be dropped and every Era III row would silently
  // measure the same runs twice.
  it("counts the seasons §5.5.3's practice was in force, per era", () => {
    const cautious = playCampaign(
      { seed: 'practice-cautious', bot: 'cautious', years: 3, eras: ['e1', 'e2', 'e3'] },
      PROFILES.cautious,
    )
    // The careful family releases small fish, so the behaviour is there and the
    // gate is the fleet's opinion of it; either way the count is a number and
    // not a boolean, because the target is "≥ 4 seasons". And it is per era, not
    // one total: a campaign plays three eras and a whole-run sum would be a
    // filter on an era the practice was adopted in a different one.
    expect(Object.keys(cautious.seasonsPracticeActive).sort()).toEqual(['e1', 'e2', 'e3'])
    for (const era of ['e1', 'e2', 'e3'] as const) {
      const count = cautious.seasonsPracticeActive[era]!
      expect(Number.isInteger(count), `${era} is a count`).toBe(true)
      expect(count).toBeGreaterThanOrEqual(0)
      // §6.1's chapter-years decide the era's length, so the count cannot
      // outlast the era it belongs to. The span follows the list, which is why
      // Era II is eight years and the other two are nine.
      const eraSeasons = eraSpanYears(era, 3) * 4
      expect([32, 36]).toContain(eraSeasons)
      const played = cautious.seasons.filter(
        (s) => s.year >= eraChapterYears(era)[0]! && s.year <= eraEndYear(era, 3),
      ).length
      expect(played, `${era} played its whole span`).toBe(eraSeasons)
      expect(count, `${era} cannot outlast its era`).toBeLessThanOrEqual(eraSeasons)
    }
    // An era nobody adopts in reads zero, and reads it as a key: a missing key
    // would make "never adopted" indistinguishable from "not measured".
    const greedy = playCampaign(
      { seed: 'practice-greedy', bot: 'greedy', years: 3, eras: ['e1', 'e2', 'e3'] },
      PROFILES.greedy,
    )
    expect(greedy.seasonsPracticeActive.e3).toBe(0)
  })

  // Whether the careful family reaches the gate is a claim about the gate, and
  // it is a claim over runs: one seed decides nothing. The assertion used to be
  // a single chain, and the one seed it picked happened to fall on a careful
  // family that never got to 70 fleet reputation, so the test reported a broken
  // gate for a gate that is open.
  //
  // Over sixteen chains the careful family is in the practice for 0, 0, 0, 0, 14,
  // 0, 33, 32, 0, 0, 18, 0, 0, 0, 0 and 31 of Era III's 36 seasons — five
  // families of sixteen clear §14.3's four-season bar and the other eleven never
  // reach it, while the family that keeps everything is in it in none of the
  // sixteen. The gate is 70 fleet reputation, and the yard rewrite made it
  // harder to reach: a careful household now spends 45% of its income at the
  // counter and is ashore on a quarter of its days, which is a quarter fewer
  // chances to be taken out for by §5.2.4.3. The threshold below is 3 of 16
  // against a measured 5, and it is the *direction* the test is about — the
  // keeping family never adopts and the releasing one sometimes does — with the
  // share left to §14.3's Era III row, which is read on 20,000 runs and not here.
  //
  // A cold start in Era III alone adopts in none of them, bot included, because
  // the gate is 70 fleet reputation and a single era is not long enough to earn
  // it. That is why this is a chain and why §14.3's Era III row is read on one.
  it('is a gate the careful family gets through and the keeping one never does', () => {
    const e3Practice = (bot: 'cautious' | 'greedy', seed: string): number =>
      playCampaign({ seed, bot, years: 3, eras: ['e1', 'e2', 'e3'] }, PROFILES[bot])
        .seasonsPracticeActive.e3 ?? -1
    const seeds = Array.from({ length: 16 }, (_, i) => `practice-chain-${i}`)
    const careful = seeds.map((s) => e3Practice('cautious', s))
    const keeping = seeds.map((s) => e3Practice('greedy', s))
    // §14.3's Era III row asks for the practice in force for ">= 4 seasons", so
    // 4 is the number a family has to beat.
    const clears = careful.filter((n) => n >= 4).length
    expect(
      keeping.every((n) => n === 0),
      `greedy adopted: ${keeping.join(',')}`,
    ).toBe(true)
    expect(clears, `cautious: ${careful.join(',')}`).toBeGreaterThanOrEqual(3)
  })
}, 200_000)
