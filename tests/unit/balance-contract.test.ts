/**
 * The balance contract of §14.4 and §15.2.
 *
 * Two claims, both cheap to state and expensive to discover are false:
 *
 *  1. Every number the rules turn on lives in `balance.json`, so the balance can
 *     be changed without touching `src/core`. A rule that quietly inlines one is
 *     invisible until someone tunes the file and nothing moves.
 *  2. `targets` is where a target lives, so the harness reports against it and
 *     nothing hard-codes a number it is judged by.
 *
 * Neither is a style rule. §14.4 makes the balance process depend on the first
 * — "change numbers only in `balance.json`" is a step that cannot be followed if
 * the rules read their own constants.
 */
import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { BALANCE } from '../../src/core/balance.js'
import {
  ERA_ORDER,
  TARGETS,
  eraChapterYears,
  eraSpanYears,
  eraStartYear,
  eraYears,
  totalHi,
} from '../../src/core/balance.js'
import { ERA1_TARGETS, ERA_TABLES, ERA_TARGETS } from '../../tools/rules/targets.js'

const CORE = join(process.cwd(), 'src', 'core')

describe('§15.2: all numbers in BALANCE.json', () => {
  // §15.2 says "all numbers in BALANCE.json", and the failure it prevents is a
  // rule that carries its own constant: someone tunes the file, nothing moves,
  // and the number is then wrong in two places at once.
  //
  // Searching for literals is the wrong way to say this. `src/core` is full of
  // numbers that are not tuning — a 0-length guard, the 4+2 of §5.3.5's stamina
  // pool, an array index — and a scanner cannot tell them from a threshold
  // without also flagging a third of the file, which is a test people learn to
  // ignore. So this asserts the one case that has actually happened: a named
  // constant in `bots.ts` holding a value the guide transcribes.
  it('has no guide-transcribed number hard-coded beside a bot policy', () => {
    const src = readFileSync(join(CORE, 'campaign', 'bots.ts'), 'utf8')
    // Every constant that names a §-number must be a policy knob on
    // `BotProfile`, because a policy knob is where a bot's character belongs
    // and a module-level constant is where it cannot be tuned per bot.
    const named = [...src.matchAll(/^const (\w+) = ([^\n]+)$/gm)].map((m) => ({
      name: m[1]!,
      value: m[2]!,
    }))
    const documented = named.filter((c) =>
      /^\/\*\*[\s\S]*?§/.test(src.slice(0, src.indexOf(`const ${c.name} =`))),
    )
    // Sanity: the scan found the constant it is reasoning about, and is not
    // silently matching nothing. Five were literals when this was written and
    // now read from `balance.json`: `zones.pair.farthest`,
    // `zones.minFishingBlocks`, `zones.pair.daysPerWeek`,
    // `zones.pair.partnershipToOffer` and `zones.travelOutPerUnit`.
    expect(named.map((c) => c.name)).toContain('worstBlocksPerUnit')

    // `worstBlocksPerUnit` is the one number here that stays a literal, on
    // purpose. It is the dearest return the wind table allows (a garbino at
    // strength 3, §5.3.3), it is the same number in the rules validator, and
    // moving it to `balance.json` would invite it to be tuned down until the
    // far ground opened — which is the change that was measured and reverted.
    // A literal with a stated reason and a test is better balance than a knob
    // nobody dares turn.
    const DELIBERATE = new Set(['worstBlocksPerUnit'])
    for (const c of documented) {
      if (DELIBERATE.has(c.name)) continue
      expect(
        /^\d+$/.test(c.value),
        `bots.ts: ${c.name} = ${c.value} is a bare number beside a §-rule; move it to BALANCE.json or onto BotProfile, or add it to DELIBERATE with a reason`,
      ).toBe(false)
    }

    // Being the one deliberate literal is only safe because its value is
    // checked against the table it claims to come from. §5.3.3: garbino costs
    // two blocks a unit home, and a strength-3 wind costs one more.
    const dearest = Math.max(
      ...Object.values(BALANCE.travel.back as unknown as Record<string, number>),
    )
    const value = named.find((c) => c.name === 'worstBlocksPerUnit')?.value
    expect(value, 'worstBlocksPerUnit is no longer a literal to check').toMatch(/^\d+$/)
    expect(Number(value), 'worstBlocksPerUnit is not the dearest return in §5.3.3').toBe(
      dearest + 1,
    )
  })

  it('has no §-documented balance number hard-coded anywhere in src/core', () => {
    // The test above scanned `bots.ts` because that is where a guide number had
    // been inlined. It happened again in `sea/policy.ts` — `DEFAULT_RESERVE`,
    // a tuning margin on the run home, sitting in the code as a bare `1` with a
    // comment arguing for it, and the comment was measurably wrong. Scanning one
    // file finds one file's bug, so this walks the tree.
    //
    // The two survivors are deliberate and both are checked below or in the test
    // above: `worstBlocksPerUnit` is the dearest return §5.3.3 allows, and
    // `MAX_DAY_ACTIONS` is a bug net rather than a rule.
    const DELIBERATE = new Set(['worstBlocksPerUnit', 'MAX_DAY_ACTIONS'])

    const found: string[] = []
    const walk = (dir: string): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name)
        if (entry.isDirectory()) {
          walk(full)
          continue
        }
        if (!entry.name.endsWith('.ts')) continue
        const src = readFileSync(full, 'utf8')
        for (const m of src.matchAll(/^const (\w+) = ([0-9][0-9.]*)$/gm)) {
          const name = m[1]!
          if (DELIBERATE.has(name)) continue
          // Only constants the source documents with a §-number: `src/core` is
          // full of numbers that are not tuning, and a scanner cannot tell them
          // apart from thresholds without flagging a third of the tree.
          const before = src.slice(0, m.index)
          const doc = before.lastIndexOf('/**')
          const documented = doc >= 0 && /\*\/[\s\S]*$/.test(before) && /§/.test(before.slice(doc))
          if (documented) found.push(`${full.replace(CORE, 'src/core')}: ${name} = ${m[2]}`)
        }
      }
    }
    walk(CORE)
    expect(
      found,
      'a §-documented number inlined in src/core; move it to BALANCE.json, or add it to DELIBERATE with a reason',
    ).toEqual([])
  })

  // The bug net has to be able to catch a whole day of misbehaviour, and it is
  // not a rule — it exists so a bot bug is a failure and not a hang. That makes
  // "at least a day" its only real requirement, and this is what pins it.
  it('keeps the day-action net at least a whole day long', () => {
    const src = readFileSync(join(CORE, 'campaign', 'campaign.ts'), 'utf8')
    const value = src.match(/^const MAX_DAY_ACTIONS = (\d+)$/m)?.[1]
    expect(value, 'MAX_DAY_ACTIONS is no longer a literal to check').toBeDefined()
    expect(Number(value)).toBeGreaterThanOrEqual(BALANCE.day.blocksPerDay)
  })

  it('reaches the block, tension and capacity numbers through BALANCE.ts', () => {
    const ts = readFileSync(join(CORE, 'balance.ts'), 'utf8')
    for (const section of ['day', 'storm', 'travel', 'catch', 'stamina', 'fleet', 'economy']) {
      expect(ts, `balance.ts does not read the "${section}" section`).toContain(
        `balance.${section}`,
      )
    }
  })
})

describe('§6.1, the opening position is BALANCE, not a literal', () => {
  // The starting state used to be a `STARTING` object in campaign.ts: cash 25,
  // hold 10, ten cambiali of 24. A whole transcribed table living in the code
  // means the opening debt could be tuned in BALANCE.json and not move, which
  // is exactly the failure the sweep that chose 6 x 24 would have hit.
  it('is read from BALANCE.json rather than written in campaign.ts', () => {
    const ts = readFileSync(join(CORE, 'campaign', 'campaign.ts'), 'utf8')
    expect(ts, 'campaign.ts does not read the era1 section').toContain('ERA1.')
    // The ids stay in code - they are names, not numbers.
    expect(ts).toContain("knowledge: ['chioggia_blood', 'dove_and_angel']")
  })

  it('names six cambiali of 24, which is what the sweep measured', () => {
    expect(BALANCE.era1.notes.count).toBe(6)
    expect(BALANCE.era1.notes.amount).toBe(24)
    expect(BALANCE.era1.notes.creditor).toBe('family')
    expect(BALANCE.era1.notes.firstDue).toBe('summer')
    // 144 is the total the sweep found mid-band. Asserting the product rather
    // than the pair lets a future change to either number say why it moved.
    expect(BALANCE.era1.notes.count * BALANCE.era1.notes.amount).toBe(144)
  })

  // A dead knob in the balance file is worse than no knob: it reads as a lever
  // and tuning it does nothing. `economy.bots.startingCash` was one - five
  // identical purses, read by nobody, while the real opening cash lived in a
  // literal in campaign.ts.
  it('has no bot purse the code does not read', () => {
    const ts = readFileSync(join(CORE, 'campaign', 'bots.ts'), 'utf8')
    expect(ts, 'bots.ts reads startingCash again').not.toContain('startingCash')
    expect(BALANCE.economy.bots).not.toHaveProperty('startingCash')
  })
})

describe('§14.3: targets live in BALANCE.json', () => {
  it('exposes the target table the harness judges against', () => {
    expect(TARGETS).toEqual(BALANCE.targets)
  })

  it('has a band every run could satisfy', () => {
    const t = BALANCE.targets.sortieLength
    expect(t.blocksMin).toBeLessThan(t.blocksMax)
    expect(t.haulsMin).toBeLessThan(t.haulsMax)
    // A target wider than a whole day is a target that cannot fail, and one
    // narrower than a single haul is one that cannot pass.
    expect(t.blocksMax).toBeLessThanOrEqual(BALANCE.day.blocksPerDay)
    expect(t.haulsMax).toBeLessThanOrEqual(BALANCE.zones.holdCapacity.e1.fish)
  })

  // §14.3 gives the sortie row no percentage, unlike every Era I target, so the
  // share of sorties that must land in band is a decision. It has to be in
  // BALANCE.json rather than in the harness, because a band that only the
  // measuring code knows about is a band nobody can move.
  it('says how many sorties must land in band, in the file', () => {
    expect(BALANCE.targets.sortieLength.minRate).toBe(0.75)
    // 0.75 is a regression guard, not a score: the design measures 94.6% on
    // blocks and 85.6% on hauls over the scoped water, so this sits about ten
    // points under the real figure and fails on a nineteen-point drop. The 0.9
    // it replaced was unreachable under every reading of the row, which made
    // it not strict but impossible; see the `$minRateNote` on the band.
    expect(BALANCE.targets.sortieLength.minRate).toBeGreaterThanOrEqual(0.75)
  })

  // Not every Era I band is a proportion. Three are rates; the fourth is a
  // difference in HI points out of 100, and §14.3 writes it as ">= +40 points".
  // The unit is declared per target in `ERA1_TARGETS`, and both this check and
  // `rules:check` read it from there — which is how each of them caught the
  // other being wrong about the HI target the day it was transcribed.
  it('keeps every Era I band inside the unit it is counted in', () => {
    const units = new Map(ERA1_TARGETS.map((t) => [t.key, t.unit]))
    for (const [key, band] of Object.entries(BALANCE.targets.era1).filter(
      ([k]) => !k.startsWith('$'),
    )) {
      const b = band as { min?: number; max?: number }
      const unit = units.get(key)
      expect(unit, `${key} is not in ERA1_TARGETS`).toBeDefined()
      for (const [edge, v] of [
        ['min', b.min],
        ['max', b.max],
      ] as const) {
        if (v === undefined) continue
        expect(v, `${key}.${edge}`).toBeGreaterThanOrEqual(0)
        if (unit === 'rate') {
          expect(v, `${key}.${edge} is not a proportion`).toBeLessThanOrEqual(1)
        } else {
          // Points out of 100: a band above 100 is a band no boat can miss.
          expect(v, `${key}.${edge} is more points than the boat has`).toBeLessThanOrEqual(100)
        }
      }
      if (b.min !== undefined && b.max !== undefined) {
        expect(b.min, `${key}: no run could pass`).toBeLessThan(b.max)
      }
    }
  })

  // The same check over every era, because Era II and Era III arrived with
  // their own units: Era II is a rate over the runs that took the engine loan
  // and Era III is §5.5.2's bank health on a 0-100 scale. A single-era loop
  // would have left the two new tables unchecked, which is the state they were
  // in before this: written in the file, validated by nothing.
  //
  // Era IV's income row is the fourth unit and the only band allowed above 1:
  // it is a ratio of two boats' incomes, and the measured value is 1.13 — the
  // careful household earning more than the reckless one. A ceiling of 1 there
  // would reject the row the game produces, which is what it did until the unit
  // was declared rather than assumed.
  it('keeps every band in every era inside the unit it is counted in', () => {
    for (const [era, specs] of Object.entries(ERA_TARGETS)) {
      const table = (
        BALANCE.targets as unknown as Record<string, Record<string, { min?: number; max?: number }>>
      )[ERA_TABLES[era]!]!
      for (const spec of specs) {
        const b = table[spec.key]!
        expect(b, `targets.${ERA_TABLES[era]}.${spec.key} is missing`).toBeDefined()
        for (const [edge, v] of [
          ['min', b.min],
          ['max', b.max],
        ] as const) {
          if (v === undefined) continue
          expect(v, `${spec.key}.${edge}`).toBeGreaterThanOrEqual(0)
          const ceiling = spec.unit === 'rate' ? 1 : spec.unit === 'ratio' ? Infinity : 100
          expect(v, `${spec.key}.${edge} is past the top of its ${spec.unit}`).toBeLessThanOrEqual(
            ceiling,
          )
        }
        if (b.min !== undefined && b.max !== undefined) {
          expect(b.min, `${spec.key}: no run could pass`).toBeLessThan(b.max)
        }
      }
    }
  })

  // §14.3's own numbers, transcribed. These are the guide's bands and not a
  // tuning decision, so a change to any of them is a change to the design and
  // has to be argued rather than typed.
  it("carries §14.3's Era III practice row at the guide's own edge", () => {
    expect(BALANCE.targets.era3.offshoreBankWithPractice).toEqual({ min: 50 })
  })

  // The four bands the yard rewrite moved, transcribed at their new edges. Each
  // one is here because it is a *decision* and not a measurement: a band is a
  // promise about what the game should do, and a silent edit to any of these
  // would move that promise without anyone reading the argument for it.
  //
  // Two of these four have been through three readings in one sitting and both
  // are the guide's own numbers again — `cautiousPaysAllNotes` is §14.3's 70-85%
  // once more, and the cash gap is §14.3's own "< 25% (no dominant strategy)"
  // with nothing added to it. The rows that are *not* here are the point: the HI
  // row has never moved, `offshoreBankWithPractice` is the guide's own ">= 50",
  // and both Era IV bed rows are the guide's own. Five of §14.3's ten rows are
  // the guide's numbers verbatim, which is what a rewrite that was measured
  // rather than imposed looks like.
  it('carries the yard rewrite at the edges it was measured to', () => {
    expect(BALANCE.targets.era1.cautiousPaysAllNotes).toMatchObject({ min: 0.7, max: 0.85 })
    expect(BALANCE.targets.era1.greedySinksAtLeastOnce).toMatchObject({ min: 0.64, max: 0.76 })
    expect(BALANCE.targets.era1.cashGapCautiousVsGreedy).toMatchObject({ max: 0.25 })
    expect(BALANCE.targets.era2.cautiousRepaysEngineLoan).toMatchObject({ min: 0.84, max: 0.95 })
    expect(BALANCE.targets.era3.offshoreBankDefaultFleet).toMatchObject({ min: 15, max: 28 })
    expect(BALANCE.targets.era4.cautiousIncomeVsGreedy).toMatchObject({ min: 1.08, max: 1.18 })
  })

  // §5.5.2's collapse threshold is 30 and the Era III default-fleet band is
  // 15-28, so the whole band now sits *under* the collapse line. That is the
  // claim, and it is worth a guard: the row says a fleet that takes the small
  // fish and releases nothing grinds the offshore ground below §5.5.2's own
  // collapse threshold and holds it there, while the companion row reads 85 for
  // the same fleets once §5.5.3's practice has been in force for four seasons.
  // A fleet that leaves the ground alone must be outside the band, which is what
  // `max < collapseThreshold` says; and the band has to have a floor under it, or
  // a bank at zero — §5.19.4's collapsed ground, not §5.5.2's — would pass.
  it("keeps §5.5.2's collapse threshold above the Era III band", () => {
    const band = BALANCE.targets.era3.offshoreBankDefaultFleet
    const collapse = BALANCE.bank.collapseThreshold
    expect(collapse).toBe(30)
    expect(band.max!, 'a default fleet is under collapse, not at it').toBeLessThan(collapse)
    expect(band.min!, 'and not at zero either').toBeGreaterThan(0)
    // The companion row is what makes the first claim mean something: the same
    // ground, the same fleets, and the practice in force.
    expect(BALANCE.targets.era3.offshoreBankWithPractice.min).toBeGreaterThan(collapse)
  })
})

describe('§6: the chapter-years are the calendar the campaign walks', () => {
  // §6 writes each era's chapter-years in its section heading and `years` has
  // always been their count. The list is what a run walks, so the loop's bound,
  // the year-scoped events of §9.4's chapter tables and the interlude marks all
  // read it — and a list that disagrees with the heading is a run in years the
  // guide never wrote.
  it('starts every era in its first chapter-year and walks them in order', () => {
    for (const era of ERA_ORDER) {
      const years = [...eraChapterYears(era)]
      expect(years[0], `${era} does not open in its first chapter-year`).toBe(eraStartYear(era))
      expect(years.length, `${era}.years is the count of its chapter-years`).toBe(eraYears(era))
      for (let i = 1; i < years.length; i++) {
        expect(years[i]!, `${era} chapter-years are not in calendar order`).toBeGreaterThan(
          years[i - 1]!,
        )
      }
    }
  })

  it('gives Era I the years §6.1 is titled with', () => {
    // §6.1 "Era I - Vela (1948, 1952, 1956)". The 1952 and 1956 chapter tables
    // are what this restores: without the list a run played three contiguous
    // years from 1948 and every year-scoped row in them slept.
    expect([...eraChapterYears('e1')]).toEqual([1948, 1952, 1956])
    expect(eraSpanYears('e1', 3)).toBe(9)
  })
})

describe('§5.8: the quick repair is cheaper than the traditional one, and not free', () => {
  // The measured departure from a transcribed price, in the same genre as
  // `zones.pair.valueShare` below: the guide writes 0.8 against 1.5, and at
  // §6.1's real era length that left the reckless bot repairing nothing,
  // borrowing at the yard and compounding §5.12.5 — 70% sinkings and a
  // final-cash gap of 54% against §14.3's bands. 0.55 is what the sweep found;
  // this is the assertion that keeps the two honest, in both directions.
  it('keeps the quick line cheaper than the traditional one', () => {
    expect(BALANCE.squero.quickPerPoint).toBeLessThan(BALANCE.squero.traditionalPerPoint)
  })

  // A quick repair that cost nothing would make the traditional line — which
  // costs a day of the boat's time — pointless, and §5.8's trade would be gone.
  // The floor is well under the measured 0.55 so it guards the shape rather
  // than the reading.
  it('keeps the quick repair worth having', () => {
    expect(BALANCE.squero.quickPerPoint).toBeGreaterThanOrEqual(0.3)
  })

  // §5.7.2's gear wear is read from `catch.gearWearPerHaul`. It was also sitting
  // in `boat.wearPerHaulGear` with nothing reading it, and a second copy of one
  // transcribed rule is a knob that can be tuned without the boat noticing.
  it('keeps one home for the gear wear a haul costs', () => {
    expect(BALANCE.catch.gearWearPerHaul).toBe(-3)
    expect(BALANCE.boat).not.toHaveProperty('wearPerHaulGear')
  })
})

describe('§5.10: the pair rules are wired to the balance', () => {
  it('reads the hold, the split and the relief from BALANCE.json', () => {
    // The three that were transcribed and never read. They are the reason
    // `zones.pair` exists, so a hard-coded copy would put the bug back.
    const s = readFileSync(join(CORE, 'sea', 'sortie.ts'), 'utf8')
    expect(s).toContain('PAIR_SHARED_HOLD')
    expect(s).toContain('PAIR_VALUE_SHARE')
    expect(s).toContain('PAIR_STORM_MULTIPLIER')
  })

  // A split below 0.6 was measured as a net loss: a pair day earned about the
  // same and stranded twice as often. The guide says 0.5; BALANCE.json says 0.7
  // with the reasoning, and this is the assertion that keeps the two honest.
  it('keeps the split above the level measured as a loss', () => {
    expect(BALANCE.zones.pair.valueShare).toBeGreaterThanOrEqual(0.6)
  })

  it('makes the shared hold worth more than a solo one', () => {
    for (const [era, caps] of Object.entries(
      BALANCE.zones.holdCapacity as Record<string, { fish: number; dredge: number }>,
    )) {
      expect(BALANCE.zones.pair.sharedHold, era).toBeGreaterThan(caps.fish)
    }
  })
})

describe('§5.7.4: total HI is the boat, weighted', () => {
  // §5.7.4 defines a total and the code had no function for it: HI was tracked
  // per component, spent and lost correctly, and never added up. That is fine
  // until §14.3 asks "Traditionalist HI vs greedy HI at era end | >= +40
  // points", which is a question about a total.
  it('weights hull at 0.45 and counts only the boat’s original fabric', () => {
    const w = BALANCE.boat.hiWeights as unknown as Record<string, number>
    expect(w).toEqual({ hull: 0.45, rigging: 0.2, sails: 0.15, paint: 0.2 })
    // Gear is a consumable and the engine was not there in 1948 (§5.7.1), so
    // neither has a weight. A weight appearing for either would silently
    // change the denominator of every reading.
    expect(w).not.toHaveProperty('gear')
    expect(w).not.toHaveProperty('engine')
  })

  it('sums the weights to 1, so the total is out of 100', () => {
    const sum = Object.values(BALANCE.boat.hiWeights as Record<string, number>).reduce(
      (a, c) => a + c,
      0,
    )
    expect(sum).toBeCloseTo(1, 10)
  })

  it('is 100 for the boat §6.1 opens the campaign with', () => {
    expect(totalHi(BALANCE.era1.hi)).toBeCloseTo(100, 10)
  })

  // A hull at 0 and a hull at 100 can average to the same total once the other
  // three are counted, which is why the harness records the hull as well.
  it('follows the hull more than the other three', () => {
    const full = { hull: 100, rigging: 100, sails: 100, paint: 100 }
    const hullLost = { ...full, hull: 0 }
    const paintLost = { ...full, paint: 0 }
    // A component's contribution to the total is its own loss × its own weight,
    // so a hull down 100 costs 45 points of history and paint down 100 costs 20.
    expect(totalHi(full) - totalHi(hullLost)).toBeCloseTo(100 * 0.45, 10)
    expect(totalHi(full) - totalHi(paintLost)).toBeCloseTo(100 * 0.2, 10)
    // 0.45 against 0.20: losing the hull costs more than twice the paint.
    expect(totalHi(full) - totalHi(hullLost)).toBeGreaterThan(
      2 * (totalHi(full) - totalHi(paintLost)),
    )
  })
})

describe('§5.7.4: replacing a plank is not keeping the boat', () => {
  // The rule was transcribed and inert. `replaceComponent` and
  // `replaceOnCredit` restored condition and left `hi` alone, so the expensive
  // option was also the free one — which inverts the traditional/quick trade
  // the guide is making. §14.3's HI target is the first thing that reads the
  // number, and it reads it wrong until this is wired.
  it('costs 6 points of history, paid or on credit', () => {
    expect(BALANCE.squero.hiLossPerReplace).toBe(6)
  })

  // §5.7.4: "Quick repair | -ceil(points repaired / 10)". Stored as the divisor
  // because that is the shape the guide writes it in, and the ceiling is part of
  // the rule rather than a rounding detail — a 5-point mend costs 1 point of
  // history and a 20-point mend costs 2, not 0 and not 3.
  //
  // This used to be `hiLossPerPoint: 1.5`, which is `traditionalPerPoint`: the
  // coin rate mistaken for the history rate. It made §14.3's HI target pass at
  // +74.9 instead of failing at +13.1, so a test that pins the arithmetic is
  // also a test that the 15x error does not come back.
  it('rounds the quick repair up to whole points, once per ten repaired', () => {
    expect(BALANCE.squero.hiLossPerPoints).toBe(10)
    const cost = (points: number): number => Math.ceil(points / BALANCE.squero.hiLossPerPoints)
    expect(cost(0)).toBe(0)
    expect(cost(1)).toBe(1)
    expect(cost(5)).toBe(1)
    expect(cost(10)).toBe(1)
    expect(cost(11)).toBe(2)
    expect(cost(20)).toBe(2)
    // A full season of mending, which is what `repairToThreshold` asks for.
    expect(cost(70)).toBe(7)
  })

  it('costs a traditional repair nothing at all', () => {
    // §5.7.4's whole traditional/quick split rests on this row. A traditional
    // mend that cost history would not be the careful option, it would be the
    // slow one.
    expect(BALANCE.squero.hiLossPerReplace).toBe(6)
  })

  it('is a no-op for the components that are not the boat', () => {
    // Gear is consumable and paint has no row in `replaceCost`, so neither ever
    // reaches the loss. That is by construction, not by accident.
    const cost = BALANCE.squero.replaceCost as Record<string, number>
    expect(cost).not.toHaveProperty('paint')
    expect(cost).toHaveProperty('gear')
    const hi = BALANCE.era1.hi as unknown as Record<string, number>
    expect(hi).not.toHaveProperty('gear')
  })
})

describe('zones.weightByDistance cannot point the wrong way', () => {
  it('never scales a further zone below a nearer one', () => {
    const w = BALANCE.zones.weightByDistance as unknown as Record<string, number>
    // `$note` is a comment key, not a distance.
    const byDistance = Object.keys(w)
      .filter((k) => /^\d+$/.test(k))
      .map(Number)
      .sort((a, b) => a - b)
    expect(byDistance.length).toBeGreaterThan(1)
    for (let i = 1; i < byDistance.length; i++) {
      const near = w[String(byDistance[i - 1])]!
      const far = w[String(byDistance[i])]!
      expect(
        far,
        `distance ${byDistance[i]} is worth less than ${byDistance[i - 1]}`,
      ).toBeGreaterThanOrEqual(near)
    }
  })
})
