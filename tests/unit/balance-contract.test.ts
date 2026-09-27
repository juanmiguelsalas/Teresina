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
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import balance from '../../balance.json' with { type: 'json' }
import { TARGETS } from '../../src/core/balance.js'

const CORE = join(process.cwd(), 'src', 'core')

describe('§15.2: all numbers in balance.json', () => {
  // §15.2 says "all numbers in balance.json", and the failure it prevents is a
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
        `bots.ts: ${c.name} = ${c.value} is a bare number beside a §-rule; move it to balance.json or onto BotProfile, or add it to DELIBERATE with a reason`,
      ).toBe(false)
    }

    // Being the one deliberate literal is only safe because its value is
    // checked against the table it claims to come from. §5.3.3: garbino costs
    // two blocks a unit home, and a strength-3 wind costs one more.
    const dearest = Math.max(
      ...Object.values(balance.travel.back as unknown as Record<string, number>),
    )
    const value = named.find((c) => c.name === 'worstBlocksPerUnit')?.value
    expect(value, 'worstBlocksPerUnit is no longer a literal to check').toMatch(/^\d+$/)
    expect(Number(value), 'worstBlocksPerUnit is not the dearest return in §5.3.3').toBe(
      dearest + 1,
    )
  })

  it('reaches the block, tension and capacity numbers through balance.ts', () => {
    const ts = readFileSync(join(CORE, 'balance.ts'), 'utf8')
    for (const section of ['day', 'storm', 'travel', 'catch', 'stamina', 'fleet', 'economy']) {
      expect(ts, `balance.ts does not read the "${section}" section`).toContain(
        `balance.${section}`,
      )
    }
  })
})

describe('§14.3: targets live in balance.json', () => {
  it('exposes the target table the harness judges against', () => {
    expect(TARGETS).toEqual(balance.targets)
  })

  it('has a band every run could satisfy', () => {
    const t = balance.targets.sortieLength
    expect(t.blocksMin).toBeLessThan(t.blocksMax)
    expect(t.haulsMin).toBeLessThan(t.haulsMax)
    // A target wider than a whole day is a target that cannot fail, and one
    // narrower than a single haul is one that cannot pass.
    expect(t.blocksMax).toBeLessThanOrEqual(balance.day.blocksPerDay)
    expect(t.haulsMax).toBeLessThanOrEqual(balance.zones.holdCapacity.e1.fish)
  })

  it('keeps every Era I rate a proportion', () => {
    for (const [key, band] of Object.entries(balance.targets.era1)) {
      const b = band as { min?: number; max?: number }
      if (b.min !== undefined) {
        expect(b.min, `${key}.min`).toBeGreaterThanOrEqual(0)
        expect(b.min, `${key}.min`).toBeLessThanOrEqual(1)
      }
      if (b.max !== undefined) {
        expect(b.max, `${key}.max`).toBeGreaterThanOrEqual(0)
        expect(b.max, `${key}.max`).toBeLessThanOrEqual(1)
      }
      if (b.min !== undefined && b.max !== undefined) {
        expect(b.min, `${key}: no run could pass`).toBeLessThan(b.max)
      }
    }
  })
})

describe('§5.10: the pair rules are wired to the balance', () => {
  it('reads the hold, the split and the relief from balance.json', () => {
    // The three that were transcribed and never read. They are the reason
    // `zones.pair` exists, so a hard-coded copy would put the bug back.
    const s = readFileSync(join(CORE, 'sea', 'sortie.ts'), 'utf8')
    expect(s).toContain('PAIR_SHARED_HOLD')
    expect(s).toContain('PAIR_VALUE_SHARE')
    expect(s).toContain('PAIR_STORM_MULTIPLIER')
  })

  // A split below 0.6 was measured as a net loss: a pair day earned about the
  // same and stranded twice as often. The guide says 0.5; balance.json says 0.7
  // with the reasoning, and this is the assertion that keeps the two honest.
  it('keeps the split above the level measured as a loss', () => {
    expect(balance.zones.pair.valueShare).toBeGreaterThanOrEqual(0.6)
  })

  it('makes the shared hold worth more than a solo one', () => {
    for (const [era, caps] of Object.entries(balance.zones.holdCapacity)) {
      expect(balance.zones.pair.sharedHold, era).toBeGreaterThan(caps.fish)
    }
  })
})

describe('zones.weightByDistance cannot point the wrong way', () => {
  it('never scales a further zone below a nearer one', () => {
    const w = balance.zones.weightByDistance as unknown as Record<string, number>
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
