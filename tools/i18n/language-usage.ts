/**
 * Which Italian and Spanish lines are the English one, and which nearly are.
 *
 * `catalog-completeness.test.ts` enforces the rule — every leaf differs from the
 * English, except the ones `shared-english.ts` names — and it enforces it as a
 * pass or a fail, which is the right shape for a rule and the wrong shape for a
 * map: it cannot say *where* the English is standing in for a translation. This
 * module answers that, per leaf and per language, so the coverage report can put
 * a column per language next to every space and name the offenders one by one
 * instead of reporting that some exist.
 *
 * A "copy" here means exactly what the guard means by it: `it` or `es` holds the
 * same string as `en` at the same path, and the path is not on the agreed list.
 * The list is read from the same file the guard reads, so the report cannot
 * hold a greener opinion than the test — the two are one measurement.
 *
 * A *suspicious* line is the gap that measurement leaves. The guard compares
 * strings, so the English moved by one letter is a copy and the same English
 * with its full stop removed, its capitals lowered or its spaces doubled is not,
 * although no translator wrote it. Two independent pieces of evidence cover that
 * gap, and either is enough:
 *
 *   - **the words** — `lineSimilarity` measures how much of the English's
 *     vocabulary the line keeps and how much of its visible length: the English
 *     with its punctuation, case or spacing changed.
 *   - **the letters** — `letterChange` measures how many letters separate the two
 *     lines once case, accents, punctuation and digits are set aside, and whether
 *     every word that changed is the English's own word *spelled again*. A line
 *     one or two letters from the English whose words are the English's is a
 *     hand's slip over the English, not writing — `Campaign Completed` against
 *     `Campaing Completed`.
 *
 * `isNearEnglish` applies the thresholds in `NEAR_ENGLISH`, which live here
 * rather than in the report so there is one number and not two. It is a measure,
 * not a guard: it marks a line for a human to read, and it can be wrong.
 *
 * Why the letter evidence needs the *shape* and not only the *distance*: the
 * catalog measures Italian and Spanish lines at one letter from the English
 * (`Import file` / `Importa file`) and at two (`Scarpa of Pellestrina` /
 * `Scarpa di Pellestrina`), because a cognate ending or a swapped preposition is
 * what translating into these languages looks like. Counted as distance alone,
 * those 77 lines are indistinguishable from 77 typos. What separates them is that
 * a translation writes a *different* word — an ending added, changed or swapped —
 * while a slip spells again the word that was already there. `respells` holds
 * both shapes of that, and `NearMargins` hands over the lines that sit inside the
 * distance window and are let through — counted and listed from these same pieces
 * —, so the margin can be read and not believed, and so the report that prints it
 * does not keep a second copy of the rule to draw it with.
 *
 * Every measured pair is returned, not only the flagged ones (`compared`, closest
 * first), because "nothing is suspicious" and "nothing is close" are two
 * different states of the catalog and only the second one is a margin worth
 * trusting. A report that showed nothing at all would not say which of the two it
 * was looking at.
 */
import { en } from '../../src/i18n/translations/en.js'
import { it as itCatalog } from '../../src/i18n/translations/it.js'
import { es } from '../../src/i18n/translations/es.js'
import { SHARED_WITH_ENGLISH } from './shared-english.js'

/**
 * The line's words: runs of letters, lowercased, punctuation dropped.
 *
 * Every mark that is not a letter separates two words, so
 * `"Debits: cleared."` and `"debits cleared"` are the same two words and
 * `%{amount}` is the one word `amount`. That is the point of the function: two
 * lines that differ only in punctuation, case or spacing have to come out equal
 * here, because that difference is exactly what the string comparison above
 * cannot see.
 *
 * Digits are separators rather than words, and deliberately: a year, a price or
 * a length is spelled the same in all three languages, so counting them would
 * let `"Era I — Sail (1948)"` and `"Era I — Vela (1948)"` look two fifths alike
 * when a translator wrote the whole of it. What is measured is vocabulary.
 *
 * An accent is a letter, so `"Region"` and `"Región"` are two words and never
 * count as shared: writing the accent is a decision a translator took, and it is
 * the decision this function must not mark as an English line left standing.
 */
function wordsOf(line: string): string[] {
  return line
    .toLowerCase()
    .split(/[^\p{L}]+/u)
    .filter((word) => word.length > 0)
}

/** The catalogs that are translations of the English one. */
export type CatalogLanguage = 'it' | 'es'

const CATALOG_LANGUAGES: readonly CatalogLanguage[] = ['it', 'es']

/** One line that is the English one without an agreement behind it. */
interface LanguageCopy {
  /** The leaf's dotted path, the same key the guard uses. */
  path: string
  lang: CatalogLanguage
  /** The line itself, so the report can print what was copied rather than a key. */
  value: string
}

/** How close a line is to the English one, before any threshold is applied. */
interface LineSimilarity {
  /** Visible length: the shorter line over the longer, punctuation and case aside. */
  lengthRatio: number
  /** Shared words: those both lines have, over those either has. `1` is all of them. */
  wordOverlap: number
  /** How many words the longer of the two lines carries. */
  words: number
}

/**
 * A leaf whose line was measured against the English, and by how much.
 *
 * Every non-agreed leaf is here, not only the flagged ones: the report needs the
 * pairs that came close without passing, because "nothing is suspicious" and
 * "nothing is close" are two different states of the catalog and only the second
 * one is a margin worth trusting.
 */
export interface ComparedLine extends LanguageCopy {
  /** The English line, so the report can print the pair and not just the mark. */
  english: string
  /** The numbers the word evidence was applied to, so a reader can weigh it. */
  lengthRatio: number
  wordOverlap: number
  /** Letters the line is from the English, accents and case aside. */
  letterDistance: number
  /** Whether those letters are the English's words respelled, which is the letter evidence. */
  letterSlip: boolean
  /** Which evidence passed `NEAR_ENGLISH`, which is how the report marks it. */
  by: NearReason[]
  /** Whether the pair passed `NEAR_ENGLISH`, which is how the report marks it. */
  near: boolean
}

/**
 * The margin of one evidence: what sits close to its threshold without passing it.
 *
 * A count of hits says nothing on its own — "nothing is close" and "ten things are
 * one step away" are different states of the catalog, and only the second one is a
 * margin worth trusting — so the measure hands over the window itself and not only
 * the count. It is measured *here* and not where it is printed: the rule is
 * `isSentence` and the distance window and the shape of the change, and a report
 * that recomposed those three conditions to draw the margin would be a second
 * owner of them, telling its own story the day the rule changed.
 */
interface NearMargins {
  /**
   * The pairs no evidence marks: the universe both windows are read inside, and
   * the words window itself — `compared`'s own order is closest vocabulary first,
   * so the first rows of this list are the nearest thing the catalog has to the
   * English without being it.
   */
  legitimate: ComparedLine[]
  /** By letters: the distance window, counted and listed. */
  letters: {
    /** Legitimate lines one, and `NEAR_ENGLISH.letterChanges`, letters away. */
    atOne: number
    atTwo: number
    /** Of those, the ones the shared minima leave outside: labels, not sentences. */
    cutByMinima: number
    /**
     * The ones left: sentences, inside the window, not respelled — that is, the
     * lines this evidence deliberately lets through, closest first.
     */
    sentences: ComparedLine[]
    /**
     * The nearest sentence outside every gate, which is the edge of the margin:
     * a changed ending, one letter further than the window.
     */
    beyond: ComparedLine | null
  }
}

export interface LanguageUsage {
  /** Every leaf of the English catalog, as dotted paths. */
  leaves: string[]
  /** The copies: English in Italian or Spanish with nothing agreed about it. */
  copies: LanguageCopy[]
  /** Every leaf measured against the English, closest first. */
  compared: ComparedLine[]
  /** Of those, the ones `NEAR_ENGLISH` marks as suspicious. */
  suspicious: ComparedLine[]
  /** What came close to either threshold without passing it. */
  margin: NearMargins
  /** The agreed exceptions that are still doing their job. */
  shared: string[]
  /** Entries on the agreed list that no longer describe a real, shared leaf. */
  stale: string[]
  /** Both counts per language, for a one-line summary. */
  byLanguage: Record<CatalogLanguage, { copies: number; suspicious: number }>
}

/**
 * The numbers the word evidence is applied to.
 *
 * `lengthRatio` is measured on the words joined back together with single
 * spaces, so `"Debits: cleared."` and `"debits cleared"` are the same length:
 * what this is after is the copy that changed nothing but its punctuation, and
 * punctuation is exactly what a character count of the raw strings would let it
 * miss. `wordOverlap` is the Jaccard overlap of the two word sets, which is
 * strict on purpose: swap one word for another in a four-word line and it drops
 * to three fifths, under the threshold, because a line with a word of its own in
 * it has been translated.
 */
export function lineSimilarity(english: string, other: string): LineSimilarity {
  const englishWords = wordsOf(english)
  const otherWords = wordsOf(other)
  const englishShape = englishWords.join(' ')
  const otherShape = otherWords.join(' ')
  const longest = Math.max(englishShape.length, otherShape.length)
  const englishSet = new Set(englishWords)
  const otherSet = new Set(otherWords)
  const either = new Set([...englishSet, ...otherSet])
  const both = [...englishSet].filter((word) => otherSet.has(word)).length

  return {
    lengthRatio: longest === 0 ? 0 : Math.min(englishShape.length, otherShape.length) / longest,
    wordOverlap: either.size === 0 ? 0 : both / either.size,
    words: Math.max(englishWords.length, otherWords.length),
  }
}

/**
 * When a line counts as *almost* the English one.
 *
 * The word evidence is two numbers, and why each is here rather than only word
 * equality:
 *
 *   - `wordOverlap` — `0.8`, so a line has to read as the English. Four words
 *     in five in common is already a line no translator produced; below that the
 *     two lines have started to say different things, which is what a
 *     translation is for.
 *   - `lengthRatio` — `0.9`, *same length* said as a ratio, measured on the words
 *     with punctuation stripped. It is the brake on a line that keeps the
 *     vocabulary and loses the shape, `"Tide, tide"` against `"Tide"`, which
 *     the word overlap alone would call a perfect match.
 *
 * The letter evidence is `letterChanges`, and it is what catches the line the
 * word evidence cannot: keep the English's words and swap one for a misspelling of
 * itself and the overlap falls to a third, well under `wordOverlap`, while the
 * line is still the English. See `letterChange` for why that measure needs the
 * place of the change and not only its size.
 *
 * `minWords` — `2`, and `minChars` — `8` — are shared by both evidences. Both
 * guard the same failure: a short line that coincides (`"Base"`, `"Sal"`, `"d"`)
 * coincides because it is a name, a code or a unit, and the place for those is
 * the agreed list in `shared-english.ts`, with a reason. Under the minimum it is
 * not a sentence anyone copied, so it is not this measure's business.
 */
export const NEAR_ENGLISH = {
  wordOverlap: 0.8,
  lengthRatio: 0.9,
  /**
   * How many letters a line may differ from the English by and still be it, when
   * the difference is inside a word. Two is a slip of the hand; three is the
   * shortest real translation in the catalog (`In service` / `In servizio`, one
   * letter further and a changed ending), so this is the last number with nobody
   * behind it.
   */
  letterChanges: 2,
  minWords: 2,
  minChars: 8,
} as const

/** Which of the two independent evidences flagged a pair. */
export type NearReason = 'words' | 'letters'

/**
 * Whether a letter distance is inside the window the letter evidence reads.
 *
 * The one owner of the window, used both to mark a pair (`nearEvidence`) and to
 * count the margin (`languageUsage`): a margin drawn from a second copy of this
 * condition would keep describing the old rule after a change here.
 */
function inLetterWindow(distance: number): boolean {
  return distance >= 1 && distance <= NEAR_ENGLISH.letterChanges
}

/** One word as letters: lowercased, accents folded, digits and marks gone. */
function foldedLetters(word: string): string {
  return word.normalize('NFD').replace(/\p{M}+/gu, '')
}

/**
 * A line's letters, in one string: `"Debits: cleared."` is `debitscleared`.
 *
 * Case, accents, punctuation, spacing and digits are all set aside here, which is
 * the whole point: what this feeds is a measure of *letters changed*, so every
 * difference a translator may legitimately introduce without writing a wrong
 * word — an accent, a capital, a full stop — has to be invisible to it. Digits go
 * with them, for the reason `wordsOf` gives: a year or a length is spelled the
 * same in all three languages.
 */
function lettersOf(line: string): string {
  return wordsOf(line).map(foldedLetters).join('')
}

/** How many letters separate two folded lines: substitutions, insertions, deletions. */
function letterDistance(english: string, other: string): number {
  const before = lettersOf(english)
  const after = lettersOf(other)
  let previous = Array.from({ length: after.length + 1 }, (_, index) => index)

  for (let i = 1; i <= before.length; i += 1) {
    const row = [i]

    for (let j = 1; j <= after.length; j += 1) {
      row[j] = Math.min(
        (previous[j] ?? 0) + 1,
        (row[j - 1] ?? 0) + 1,
        (previous[j - 1] ?? 0) + (before[i - 1] === after[j - 1] ? 0 : 1),
      )
    }

    previous = row
  }

  return previous[after.length] ?? 0
}

/** A word's letters in alphabetical order: `campaign` is `aacgimnp`. */
function sortedLetters(word: string): string {
  return [...word].sort().join('')
}

/**
 * Whether one word is the other *spelled again* — the English's own word, put
 * down wrong, rather than a different word in the target language.
 *
 * Two shapes, and between them they are what a slip of the hand looks like on a
 * word the writer already had in front of them:
 *
 *   - **its two ends are still there** — `receive` / `recieve`, `Tide` / `Tie`,
 *     `Species` / `Specias` — so the letters changed between them.
 *   - **it has the same letters in another order** — `campaign` / `campaing`,
 *     where a transposition of the *last* two letters moves an end and no
 *     narrower reading of "inside the word" would see it. This is the shape of
 *     the most common way an ending gets mistyped, and it is here because of it.
 *
 * What is deliberately *not* a slip is the shape real translations have: a word
 * with a different word count, or one whose letters are not the English's at all
 * — `region` / `regione`, `premium` / `premio`, `of` / `di`. Those are endings
 * added, endings changed and whole words swapped, which is what translating into
 * Italian and Spanish is made of. The measurement behind this line is in the
 * coverage report: it is what leaves the 10 nearest legitimate lines alone.
 */
function respells(english: string, other: string): boolean {
  if (english === other) {
    return false
  }

  const keepsEnds = english.at(0) === other.at(0) && english.at(-1) === other.at(-1)

  return keepsEnds || sortedLetters(english) === sortedLetters(other)
}

/** What a line's letters did to the English's, word by word. */
interface LetterChange {
  /** Letters the two lines are apart, accents and case aside. */
  distance: number
  /**
   * Whether every word that changed is the English's own word spelled again, and
   * whether any word changed at all.
   *
   * A different word count is never a slip: a line that gained or lost a word is
   * writing, whatever the letters cost. A word of one or two letters is exempt for
   * free, because in `"of"` every letter is an end — it cannot both keep its ends
   * and change.
   */
  slip: boolean
}

/**
 * The letter evidence: how far the line is from the English in letters, and
 * whether those letters are the English's words respelled.
 */
function letterChange(english: string, other: string): LetterChange {
  const distance = letterDistance(english, other)
  const before = wordsOf(english).map(foldedLetters)
  const after = wordsOf(other).map(foldedLetters)

  if (before.length !== after.length) {
    return { distance, slip: false }
  }

  let changed = false

  for (let index = 0; index < before.length; index += 1) {
    const was = before[index] ?? ''
    const is = after[index] ?? ''

    if (was === is) {
      continue
    }

    if (!respells(was, is)) {
      return { distance, slip: false }
    }

    changed = true
  }

  return { distance, slip: changed }
}

/** The three measured numbers of one pair, and the evidence they add up to. */
interface NearEvidence {
  similarity: LineSimilarity
  change: LetterChange
  /** Empty when neither evidence fires; one or both of them otherwise. */
  by: NearReason[]
}

/**
 * Whether the English line is long enough for either evidence to judge: **two**
 * words and **eight** letters, the minima both evidences share.
 *
 * Below them the line is not a sentence anyone copied — `"Base"`, `"Sal"`, `"d"`
 * coincide because they are names, codes or units, and the place for those is the
 * agreed list in `shared-english.ts`, with a reason.
 *
 * Exported because the guards ask this question —which lines are sentences at
 * all— and they have to ask the measure's own version of it rather than a second
 * one built to agree with it.
 */
export function isSentence(english: string): boolean {
  const words = wordsOf(english)

  return words.length >= NEAR_ENGLISH.minWords && words.join(' ').length >= NEAR_ENGLISH.minChars
}

/**
 * Measures a pair once and says which evidence flags it.
 *
 * The only place the thresholds are applied, so that the report, the worklist, the
 * margin and the guard cannot disagree about what "suspicious" means: every
 * caller reads what this returns, and `isNearEnglish` is it with the reasons
 * thrown away.
 */
function nearEvidence(english: string, other: string): NearEvidence {
  const similarity = lineSimilarity(english, other)
  const change = letterChange(english, other)
  const by: NearReason[] = []

  // An exactly equal line is the *other* measure's finding — a copy, which the
  // guard already fails on — and `isSentence` guards a short line that coincides
  // because it is a name, a code or a unit. Both are checked before either
  // evidence, so neither can fire on a pair that is not a sentence. The word
  // count follows from `isSentence`: with the English at two words or more, the
  // longer of the two lines is at two words or more by definition.
  if (english !== other && isSentence(english)) {
    if (
      similarity.lengthRatio >= NEAR_ENGLISH.lengthRatio &&
      similarity.wordOverlap >= NEAR_ENGLISH.wordOverlap
    ) {
      by.push('words')
    }

    if (change.slip && inLetterWindow(change.distance)) {
      by.push('letters')
    }
  }

  return { similarity, change, by }
}

/**
 * Whether `other` is the English line in everything but punctuation, case,
 * spacing or one or two letters inside a word — the near copy the string
 * comparison cannot see.
 */
export function isNearEnglish(english: string, other: string): boolean {
  return nearEvidence(english, other).by.length > 0
}

/** Every leaf of a catalog as `dotted.path -> line`. */
function leavesOf(
  node: unknown,
  prefix = '',
  out = new Map<string, string>(),
): Map<string, string> {
  if (node !== null && typeof node === 'object') {
    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
      leavesOf(value, prefix ? `${prefix}.${key}` : key, out)
    }

    return out
  }

  out.set(prefix, String(node))
  return out
}

/**
 * The catalogs' comparative reading, leaf by leaf.
 *
 * `stale` is the anti-rot half the guard also checks, reported here so the
 * document and the test agree about what "the agreed list" currently means: an
 * entry whose line has since been translated, or whose leaf is gone, is an
 * agreement nobody needs.
 */
export function languageUsage(): LanguageUsage {
  const catalogs: Record<CatalogLanguage, Map<string, string>> = {
    it: leavesOf(itCatalog),
    es: leavesOf(es),
  }
  const english = leavesOf(en)
  const copies: LanguageCopy[] = []
  const compared: ComparedLine[] = []
  const shared = new Set<string>()

  for (const [path, line] of english) {
    for (const lang of CATALOG_LANGUAGES) {
      const other = catalogs[lang].get(path)

      if (other === line) {
        if (SHARED_WITH_ENGLISH.has(path)) {
          shared.add(path)
        } else {
          copies.push({ path, lang, value: line })
        }
        continue
      }

      // An agreed leaf is read as English on purpose, punctuation included, so
      // it is neither a copy nor a suspicion. A missing line is the completeness
      // guard's business, not this measurement's.
      if (other === undefined || SHARED_WITH_ENGLISH.has(path)) {
        continue
      }

      const { similarity, change, by } = nearEvidence(line, other)

      compared.push({
        path,
        lang,
        value: other,
        english: line,
        lengthRatio: similarity.lengthRatio,
        wordOverlap: similarity.wordOverlap,
        letterDistance: change.distance,
        letterSlip: change.slip,
        by,
        near: by.length > 0,
      })
    }
  }

  const stale = [...SHARED_WITH_ENGLISH].filter((path) => {
    const line = english.get(path)

    return (
      line === undefined || !CATALOG_LANGUAGES.some((lang) => catalogs[lang].get(path) === line)
    )
  })

  // Closest first: the line that kept the most of the English is the one to read
  // first, so the order is the measurement's own numbers and not the alphabet.
  compared.sort(
    (a, b) =>
      b.wordOverlap - a.wordOverlap ||
      b.lengthRatio - a.lengthRatio ||
      a.path.localeCompare(b.path) ||
      a.lang.localeCompare(b.lang),
  )

  const suspicious = compared.filter((line) => line.near)
  const countIn = (lang: CatalogLanguage): { copies: number; suspicious: number } => ({
    copies: copies.filter((copy) => copy.lang === lang).length,
    suspicious: suspicious.filter((line) => line.lang === lang).length,
  })

  // The margin, composed from the same pieces the mark is composed from — the
  // window, `isSentence`, the shape of the change — and measured once so that the
  // report prints it instead of recomposing it.
  const legitimate = compared.filter((line) => !line.near)
  const window = legitimate.filter((line) => inLetterWindow(line.letterDistance))
  const closestFirst = (a: ComparedLine, b: ComparedLine): number =>
    a.letterDistance - b.letterDistance ||
    a.path.localeCompare(b.path) ||
    a.lang.localeCompare(b.lang)
  const sentences = window.filter((line) => isSentence(line.english)).sort(closestFirst)
  const beyond = legitimate
    .filter((line) => line.letterDistance > NEAR_ENGLISH.letterChanges && isSentence(line.english))
    .sort(closestFirst)

  return {
    leaves: [...english.keys()],
    copies: copies.sort((a, b) => a.path.localeCompare(b.path) || a.lang.localeCompare(b.lang)),
    compared,
    suspicious,
    margin: {
      legitimate,
      letters: {
        atOne: window.filter((line) => line.letterDistance === 1).length,
        atTwo: window.filter((line) => line.letterDistance === NEAR_ENGLISH.letterChanges).length,
        cutByMinima: window.length - sentences.length,
        sentences,
        beyond: beyond[0] ?? null,
      },
    },
    shared: [...shared].sort(),
    stale: stale.sort(),
    byLanguage: { it: countIn('it'), es: countIn('es') },
  }
}
