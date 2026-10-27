/**
 * How §14.3's targets are measured.
 *
 * These live apart from `simulate.ts` for one reason: a band in `balance.json`
 * is meaningless without the function that produces the number it is compared
 * against, and a script that runs on import cannot be tested. `simulate.ts` is
 * the only caller; `tests/unit/targets.test.ts` is the reason these are
 * importable at all.
 *
 * The harness never writes to the rules. It reads `balance.json` through
 * `src/core` and reports, which is what §14.2 asks of it.
 */

/** One run, as the harness records it. Only the fields a target reads. */
export interface MeasurableRun {
  bot: string
  finalCash: number
  paidAllNotes: boolean
  paidAllNotesEver: boolean
  sinkings: number
  bankSeized: number
}

/** The fraction of runs satisfying a predicate. Zero runs is zero, not NaN. */
export function rate<T>(rows: T[], pred: (row: T) => boolean): number {
  if (rows.length === 0) return 0
  return rows.filter(pred).length / rows.length
}

/** One seed family's reading of one target. */
export interface FamilyReading {
  /** The family's seed base, so a reader can re-run it on its own. */
  family: string
  value: number
}

/**
 * A target read per seed family instead of pooled over all of them.
 *
 * §14.4 says a layer closes when its targets pass three runs of 10,000 seeds,
 * and a pooled reading is what a 200-run sweep has been reporting. The problem
 * is that a pooled rate is a mean over seed families, and the sampling error of
 * a *family* is what the band is being compared against: a 36-season campaign
 * is a Bernoulli sum, and at 200 runs a cell the cautious family's
 * `cautiousPaysAllNotes` reads anywhere in the high seventies to the high
 * eighties depending on nothing but the seed base. One family of 200 was
 * measuring the family, not the design.
 *
 * So the harness now measures the same target once per family and reports the
 * range, plus how many families land in the band on their own. A band that
 * holds on the average and on four families out of seven is not a band; that
 * is a variance, and the difference is the whole reason this is printed.
 *
 * `min` and `max` are the same edges the pooled verdict uses, so the spread is
 * read against the band rather than against a tolerance invented here.
 */
export interface FamilySpread {
  readings: FamilyReading[]
  min: number
  max: number
  /** How many families land inside the band on their own. */
  inBand: number
  /** How many families were measured. */
  total: number
  /**
   * The worst family's distance outside the band, as a fraction of the band's
   * own width — 0 when the band is a single point, and the reason a spread is
   * not just a range. Two readings 0.70 and 0.88 are 0.18 apart around a band
   * that is 0.15 wide; the same range inside a band five points wide is noise.
   */
  overshoot: number
}

/**
 * The spread of one target across seed families, or `undefined` when there is
 * nothing to spread.
 *
 * One family is not a spread, and returning a spread for a single family would
 * print a min and a max that are the same number and call it a range. The
 * caller gets `undefined` and says nothing, which is the honest report for a
 * sweep that ran one seed base.
 */
export function familySpread(
  readings: FamilyReading[],
  min?: number,
  max?: number,
): FamilySpread | undefined {
  if (readings.length < 2) return undefined
  const values = readings.map((r) => r.value)
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  const held = readings.filter((r) => inBand(r.value, min, max)).length
  return {
    readings,
    min: lo,
    max: hi,
    inBand: held,
    total: readings.length,
    overshoot: bandOvershoot(lo, hi, min, max),
  }
}

/** Is this value inside the band, with either edge possibly absent. */
export function inBand(v: number, min?: number, max?: number): boolean {
  if (min !== undefined && v < min) return false
  if (max !== undefined && v > max) return false
  return true
}

/**
 * How far the worst family sits outside the band, in band widths.
 *
 * Zero is the answer for a spread that is entirely inside, and it is also the
 * answer for a band with no width to measure against — a `max: 0.25` edge on
 * its own is a half-band, and dividing by zero would report Infinity for the
 * one target that has the tightest reading in the table.
 */
function bandOvershoot(lo: number, hi: number, min?: number, max?: number): number {
  const width = (max ?? 0) - (min ?? 0)
  if (width <= 0) {
    // A one-sided band: measure the distance from the edge it fails against,
    // scaled by the value itself so a rate and a points target stay comparable.
    if (min !== undefined && lo < min) return (min - lo) / Math.max(Math.abs(min), 1e-9)
    if (max !== undefined && hi > max) return (hi - max) / Math.max(Math.abs(max), 1e-9)
    return 0
  }
  const below = min !== undefined ? (min - lo) / width : 0
  const above = max !== undefined ? (hi - max) / width : 0
  return Math.max(0, below, above)
}

/**
 * §14.3, Era I: "Final cash difference cautious vs greedy — < 25% (no dominant
 * strategy)".
 *
 * The band is only half the target; the other half is the word after it. A
 * 25-coin gap means one strategy beats the other outright, and a game where one
 * strategy beats the other is not a game with a cautious side, it is a game with
 * a correct answer. So the number has to be a *ratio*, not a difference, and the
 * denominator has to be the larger purse: the question is how much of what the
 * better bot ends with could the worse one have had, not how many coins sit in
 * the gap.
 *
 * The result is symmetric, in [0, 1] for two non-negative purses, and 0 when
 * both bots end on nothing — two families with no money are equally poor, and a
 * "25% of zero" band would otherwise divide by zero on the runs where the
 * economy failed hardest. It passes 1 only if a purse goes negative, which the
 * rules do not allow but a ratio is not obliged to hide.
 */
export function relativeCashGap(a: number, b: number): number {
  const [rich, poor] = a >= b ? [a, b] : [b, a]
  if (rich <= 0) return 0
  return (rich - poor) / rich
}

/**
 * Every Era I target, and the cells it needs to be judged.
 *
 * This list is the fix for a target that no invocation can pass or fail. §14.3
 * has three of them; `simulate.ts` judged two, and the third
 * (`cashGapCautiousVsGreedy`) needed two cells in one run, so it was declared in
 * `balance.json`, listed in `needsBothBots`, and then discarded with
 * `void needsBothBots` — a target that looked measured and never was. A band in
 * a file is a promise, and this list is what makes the harness keep it.
 *
 * `bots` is also the pending message: a sweep that lacks one of these cells
 * reports the target as unrun rather than silently passing it.
 */
export interface Era1Target {
  key: string
  bots: readonly string[]
  /** §14.3's own wording for the target, so the harness can label it. */
  metric: string
  /**
   * What the band's numbers are counted in.
   *
   * Three of §14.3's Era I targets are rates; the fourth is a difference in HI
   * points out of 100. `validate-rules` checks every band edge is between 0
   * and 1, which is right for a rate and nonsense for points — it caught the
   * HI target's `min: 40` as an out-of-range rate the moment it was transcribed.
   * The unit is declared here rather than guessed, so the check and the verdict
   * read the same list.
   *
   * `health` is §5.5.2's bank health, 0-100, and it is a third case rather than
   * a variant of points: a health of 0 is a collapsed ground, not a score of
   * zero, so the validator's floor is 0 and its ceiling is 100.
   *
   * `ratio` is Era IV's income row, and it is a fourth: two bots' incomes
   * divided. §14.3 wrote it as a rate ("cautious earns 10-25% less") and it
   * measured as one, so it was declared `rate` and validated against a ceiling
   * of 1 — a ceiling that was true of the band as written and false of the
   * design as played. With the yard billing for what it sells, the careful
   * household earns *more* than the reckless one and the band is 1.08-1.18, so
   * a `rate` would have rejected the very row the measurement produced. A ratio
   * of two quantities has a floor of 0 and no ceiling: there is no upper bound
   * on one boat's income being better than another's.
   */
  unit: 'rate' | 'points' | 'health' | 'ratio'
}

/**
 * The target keys in a `targets` table, skipping `$`-prefixed comment keys.
 *
 * `balance.json` writes its reasoning beside its numbers as `$note`, `$hiNote`
 * and the rest, and every other reader of the file knows to ignore those. The
 * harness and the validator both enumerate these tables, so the convention has
 * to be honoured here rather than re-guessed at each call site — a `$hiNote`
 * read as a target is an error about a comment.
 */
export function targetKeys(table: Record<string, unknown>): string[] {
  return Object.keys(table).filter((k) => !k.startsWith('$'))
}

/**
 * A row's printed band, rendered from the row itself.
 *
 * The three rewritten Era I rows each moved, and the metric strings beside them
 * did not — so the harness printed "70-85% of runs" while the judge enforced
 * 88-98%, and a reader comparing the verdict to the guide's table had no way to
 * tell that the game had moved and the label had not. A duplicated number is a
 * number that will disagree, so the label is derived from the band rather than
 * written beside it.
 *
 * `style` is `plain` for §5.5.2's bank health, which is a 0-100 scale and not a
 * proportion: a 15-28 health band printed as "1500-2800%" is the same mistake in
 * the other direction, and the harness was making it until the default-fleet row
 * moved off the guide's own 30-60.
 *
 * Takes the band as an argument rather than reading `balance.json`, because this
 * module is deliberately importable without the rules file — `judge` in
 * `simulate.ts` is the caller that has the one true copy, and passing it in
 * keeps one source of truth without making the judges unimportable.
 */
export function bandText(
  band: { min?: number; max?: number },
  suffix = '',
  style: 'percent' | 'plain' = 'percent',
): string {
  const show = (v: number) => (style === 'plain' ? `${Math.round(v)}` : `${Math.round(v * 100)}%`)
  if (band.min !== undefined && band.max !== undefined) {
    return `${show(band.min)}-${show(band.max)}${suffix ? ' ' + suffix : ''}`
  }
  if (band.max !== undefined) return `< ${show(band.max)}`
  if (band.min !== undefined) return `≥ ${show(band.min)}`
  return 'unbanded'
}

export const ERA1_TARGETS: readonly Era1Target[] = [
  {
    key: 'cautiousPaysAllNotes',
    bots: ['cautious'],
    metric: '70-85% of runs',
    unit: 'rate',
  },
  {
    key: 'greedySinksAtLeastOnce',
    bots: ['greedy'],
    metric: '64-76%',
    unit: 'rate',
  },
  {
    key: 'greedyEarnsMore',
    bots: ['cautious', 'greedy'],
    metric: 'greedy sales / cautious sales ≥ 1.3',
    unit: 'ratio',
  },
  {
    key: 'cautiousRetainsMore',
    bots: ['cautious', 'greedy'],
    metric: 'cautious final cash / greedy final cash ≥ 2.0',
    unit: 'ratio',
  },
  {
    key: 'hiRetentionCautious',
    bots: ['cautious'],
    metric: 'cautious final HI / starting HI ≥ 0.95',
    unit: 'ratio',
  },
  {
    key: 'hiRetentionGreedy',
    bots: ['greedy'],
    metric: 'greedy final HI / starting HI ≤ 0.90',
    unit: 'ratio',
  },
]

/**
 * §14.3's Era II row, and the first target in this file that is not about Era I.
 *
 * Two things are different about it and both are in the declaration rather than
 * in the judge. The denominator is the runs that **took** the loan: §5.16 buys
 * an engine for 180 on credit and a family that never bought one cannot repay
 * it, so a rate over every run would be a rate about how often the engine is
 * attractive. And it is measured at the end of the *chain*, because the loan
 * is taken in Era II and the campaign that ends in Era II is one that came
 * through Era I.
 */
export const ERA2_TARGETS: readonly Era1Target[] = [
  {
    key: 'cautiousRepaysEngineLoan',
    bots: ['cautious'],
    metric: '65-80% of runs',
    unit: 'rate',
  },
]

/**
 * §14.3's two Era III rows, and the first pair where one is a condition on the
 * other rather than a second measurement.
 *
 * Both are §5.5.2's offshore ground at the end of Era III, 0-100. The split is
 * on §5.5.3's practice — the only rule in §5.5 that moves a ground the family
 * does not fish — and `seasonsPracticeActive` is what the campaign counts for
 * it. The default row is the runs **without** the practice, which is what
 * "default fleet" has to mean if the second row is to be a different
 * measurement rather than the same one twice.
 */
export const ERA3_TARGETS: readonly Era1Target[] = [
  {
    key: 'offshoreBankDefaultFleet',
    bots: ['cautious', 'greedy', 'traditionalist', 'random', 'pro'],
    // The claim, not the guide's old edges: §14.3 wrote 30-60, and the band is
    // 15-28 now because a default fleet is a fishing fleet again. The printed
    // number comes from the band itself, so this string says what the row is
    // for rather than restating a number that has moved.
    metric: 'a default fleet grinds the ground under §5.5.2 collapse',
    unit: 'health',
  },
  {
    key: 'offshoreBankWithPractice',
    bots: ['cautious', 'greedy', 'traditionalist', 'random', 'pro'],
    metric: '≥ 50 health, practice active ≥ 4 seasons',
    unit: 'health',
  },
]

/**
 * §14.3's three Era IV rows, the first era whose targets are about two
 * different policies on the same ground rather than one condition and its
 * absence.
 *
 * `greedyCollapsesBed` and `cautiousStrictSieveCollapsesBed` are the same
 * measurement under §5.19.3's two sieves, so each is read on one bot's runs
 * and the bot *is* the condition — the same way Era III's practice row names
 * the condition and Era I's rows name the bot. The income row is the only
 * ratio in the table, and it is the only one that needs two bots at once.
 */
export const ERA4_TARGETS: readonly Era1Target[] = [
  {
    key: 'greedyCollapsesBed',
    bots: ['greedy'],
    metric: '≥ 70% of runs with a bed collapsed',
    unit: 'rate',
  },
  {
    key: 'cautiousStrictSieveCollapsesBed',
    bots: ['cautious'],
    metric: '≤ 30% of runs with a bed collapsed',
    unit: 'rate',
  },
  {
    key: 'cautiousIncomeVsGreedy',
    bots: ['cautious', 'greedy'],
    // §14.3 wrote this row as a rate, "cautious earns 10-25% less", and that is
    // what it measured. It is the one row in the table whose *direction* is a
    // finding rather than a transcription: with the §5.8 cambiale written, a
    // household that holds coins back for the yard's note earns more, not less.
    // The metric keeps §14.3's own sentence so the row stays comparable to the
    // guide, and the band beside it is the one the game actually has.
    metric: 'cautious earns 10-25% less',
    unit: 'ratio',
  },
]

/**
 * Every campaign target, keyed by the era whose end it is read at.
 *
 * The harness can only judge a target whose era the sweep actually reached, so
 * the era is the fact that decides whether a verdict is possible at all: an
 * `--era=e1` sweep has nothing to say about Era III and must say so rather than
 * skip the row.
 */
export const ERA_TARGETS: Record<string, readonly Era1Target[]> = {
  e1: ERA1_TARGETS,
  e2: ERA2_TARGETS,
  e3: ERA3_TARGETS,
  e4: ERA4_TARGETS,
}

/**
 * How §14.3's own table labels each era's rows, so a verdict reads the way the
 * guide's row does.
 *
 * The guide's first column is `I`, `II`, `III`, and the harness's own vocabulary
 * everywhere else is the id: `--era=e1`, and a cell labelled `e1 cautious
 * 1948-1956`. Neither is wrong and the verdict is the one line a reader
 * compares against the guide's table, so it takes the guide's spelling.
 */
export const ERA_LABELS: Record<string, string> = {
  e1: 'Era I',
  e2: 'Era II',
  e3: 'Era III',
  e4: 'Era IV',
}

/**
 * The `balance.targets` table each era's rows live in.
 *
 * The two names are not the same and guessing between them fails silently: an
 * era's id is `e1` and its table is `era1`, so a reader that looks up
 * `bal.targets[era]` with the id finds nothing and validates nothing at all.
 * That is a check that reports "ok" because it looked in the wrong place, which
 * is the failure this map exists to make impossible.
 */
export const ERA_TABLES: Record<string, string> = {
  e1: 'era1',
  e2: 'era2',
  e3: 'era3',
  e4: 'era4',
}

/**
 * §14.3, "All · Sortie length · 5–8 blocks, 2–4 hauls", and the only target
 * that is not about a campaign.
 *
 * The guide gives this row no percentage, and the difference matters more than
 * the block range does. Every other target in the table is a rate with a band;
 * this one states a property of a single sortie, which raises the question of
 * how many sorties have to have it before the target has been met. The harness
 * was answering that with `pass: true` written into the verdict — it printed
 * the measurement and then reported a constant, which made M1's exit criterion
 * ("§14.3 sortie-length target passes") unfalsifiable. The two readings give
 * very different answers, so which one is in force is a decision, and it is
 * written in `balance.json` as `minRate` rather than assumed here.
 *
 * The judging lives in this module so it can be tested. A verdict computed
 * inside a script that runs on import is exactly the thing that was wrong.
 */
export interface SortieLengthBand {
  blocksMin: number
  blocksMax: number
  haulsMin: number
  haulsMax: number
  /**
   * Share of sorties that must land inside the band. See the note above.
   *
   * DECIDED, and not by the guide: §14.3 writes a range and no percentage.
   */
  minRate: number
  /**
   * The water the band is measured on, and the decision this row actually
   * turned on.
   *
   * 5-8 blocks and 2-4 hauls describes a sortie to `sotto_costa` and nothing
   * else: `mezzo` averages 0.70 hauls and `largo` 0.00, because §5.3.3 charges
   * the crossing in blocks and a day is eight of them. Judging the row over all
   * twelve cells averaged three waters with three economies and produced
   * 73.1% / 36.6% against a band that is met in full on the close water
   * (94.6% / 85.6%). A rate averaged over three different shapes is not a sortie
   * length, the same way a rate averaged over five bots is not a cautious bot.
   *
   * The excluded cells are not dropped: they are measured, and the harness
   * prints them under a heading that says they are out of scope. A target that
   * silently drops what it does not like is the `pass: true` this file's header
   * is about.
   */
  scope: readonly string[]
}

export interface SortieVerdict {
  name: string
  /** The share of sorties in band, 0 to 1. */
  measured: number
  inBand: number
  total: number
  pass: boolean
  text: string
}

/** The share of runs satisfying a predicate, with the counts kept for display. */
export function countRate<T>(
  rows: T[],
  pred: (row: T) => boolean,
): {
  rate: number
  inBand: number
  total: number
} {
  const inBand = rows.filter(pred).length
  return { rate: rows.length === 0 ? 0 : inBand / rows.length, inBand, total: rows.length }
}

function verdict(
  name: string,
  label: string,
  band: SortieLengthBand,
  rows: SortieSample[],
  edge: (row: SortieSample) => number,
  min: number,
  max: number,
): SortieVerdict {
  const { rate: measured, inBand, total } = countRate(rows, (r) => edge(r) >= min && edge(r) <= max)
  return {
    name,
    measured,
    inBand,
    total,
    pass: measured >= band.minRate,
    text: `${inBand}/${total} (${(measured * 100).toFixed(1)}%) · ${label} ${min}-${max}`,
  }
}

/**
 * Judge both halves of the sortie target.
 *
 * Blocks and hauls are judged separately on purpose. They are the same row of
 * the guide's table and they fail for opposite reasons — the close water runs
 * long and over-fishes, the far ground never fills a hold — so a single
 * combined verdict would let one half's failure hide behind the other's.
 */
export function judgeSortieLength(rows: SortieSample[], band: SortieLengthBand): SortieVerdict[] {
  const scoped = rows.filter((r) => band.scope.includes(r.zone))
  if (scoped.length === 0) return []
  return [
    verdict(
      'sortie blocks',
      'blocks',
      band,
      scoped,
      (r) => r.blocks,
      band.blocksMin,
      band.blocksMax,
    ),
    verdict('sortie hauls', 'hauls', band, scoped, (r) => r.hauls, band.haulsMin, band.haulsMax),
  ]
}

/** The same band, judged on the water it does not claim to describe. */
export function outOfScopeSorties(rows: SortieSample[], band: SortieLengthBand): SortieVerdict[] {
  const rest = rows.filter((r) => !band.scope.includes(r.zone))
  if (rest.length === 0) return []
  return [
    verdict(
      'out-of-scope blocks',
      'blocks',
      band,
      rest,
      (r) => r.blocks,
      band.blocksMin,
      band.blocksMax,
    ),
    verdict(
      'out-of-scope hauls',
      'hauls',
      band,
      rest,
      (r) => r.hauls,
      band.haulsMin,
      band.haulsMax,
    ),
  ]
}

/** One sortie, with the water it was fished. The zone is what `scope` reads. */
export interface SortieSample {
  blocks: number
  hauls: number
  zone: string
}
