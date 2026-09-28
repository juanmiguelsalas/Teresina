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
   */
  unit: 'rate' | 'points'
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
    metric: '30-50%',
    unit: 'rate',
  },
  {
    key: 'cashGapCautiousVsGreedy',
    bots: ['cautious', 'greedy'],
    metric: '< 25%',
    unit: 'rate',
  },
  {
    key: 'traditionalistHiVsGreedyHi',
    bots: ['traditionalist', 'greedy'],
    metric: '≥ +40 points',
    unit: 'points',
  },
]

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
