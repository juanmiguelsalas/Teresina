/**
 * No catalog leaf without a reader.
 *
 * Dead copy is not free: a leaf nothing renders still has to be carried in three
 * languages, still shows up in every translation pass, and is the perfect hiding
 * place for a line that was never translated, because no screen ever contradicts
 * it. `nav.labButton` — "Lab" in Italian and Spanish both — sat there for months
 * after the M1 debug screen it belonged to had been replaced, and the
 * `passengers`, `panels`, `lab` and `instruments` spaces were the same thing at
 * scale: 146 leaves removed in one pass, none of them read by a single
 * component.
 *
 * [catalog-usage.ts](../../tools/i18n/catalog-usage.ts) reads the source and
 * reports which leaves are read, by chain, by alias, by path literal, and which
 * subtrees a computed read covers. This file turns that into a rule: every leaf
 * has to have a reader, and there is no other way to keep one.
 *
 * One list keeps it honest: `READ_BY_COMPUTED_KEY`
 * ([computed-reads.ts](../../tools/i18n/computed-reads.ts)) declares every
 * computed read. The scan finds them whether or not they are declared, so a new
 * one fails the test until it is written down — that is what stops
 * `Object.values(strings.something)` from quietly turning a whole dead subtree
 * into a "read" one.
 *
 * Both live in `tools/i18n/` because the coverage report reads them too
 * (`npm run catalog:coverage`): a report that classified leaves by a different
 * scanner than the guard would be a second opinion about the same fact.
 *
 * There used to be a second list, `RESERVED`, holding subtrees kept without a
 * reader and the reason each one had none. `passengers` was its only entry: the
 * ten cards of `content/rules/passengers.json` and their forty translated lines,
 * written ahead of the screen that would draw them. That screen is
 * [CharterScreen](../../src/ui/screens/CharterScreen.tsx) — §5.17's quay, which
 * draws the deck and takes a card's call — so the namespace is read now, the
 * reservation was pruned, and the list that could excuse a leaf went with it.
 * The lesson the file keeps is the one the entry proved: a reservation is only
 * as good as the screen it names, and a namespace that loses its screen loses
 * its excuse.
 */
import { describe, expect, it } from 'vitest'
import passengersData from '../../content/rules/passengers.json' with { type: 'json' }
import { catalogUsage } from '../../tools/i18n/catalog-usage.js'
import { READ_BY_COMPUTED_KEY } from '../../tools/i18n/computed-reads.js'

const usage = catalogUsage()

// The declared computed reads are data, not test fixtures: the coverage report
// prints them, so they live in `tools/i18n/computed-reads.ts` and this file
// only asserts that the list and the scan agree.
describe('no catalog leaf without a reader', () => {
  it('finds a reader for every leaf', () => {
    expect(usage.unread, 'these leaves are in the catalog but no source file reads them').toEqual(
      [],
    )
  })

  it('declares every computed read, and only those that exist', () => {
    const detected = [...usage.dynamicRoots.keys()].sort()
    const declared = [...READ_BY_COMPUTED_KEY.keys()].sort()

    expect(
      detected.filter((prefix) => !READ_BY_COMPUTED_KEY.has(prefix)),
      'a computed read appeared: declare it with the lookup that reads it',
    ).toEqual([])

    expect(
      declared.filter((prefix) => !usage.dynamicRoots.has(prefix)),
      'these reads are declared but no longer computed: prune them',
    ).toEqual([])
  })

  it('covers the forty leaves of the deck the charter quay draws', () => {
    // The namespace that used to be reserved, now read through one computed
    // lookup. Every leaf is named here from the content file rather than from a
    // list in this test, so the assertion travels with the deck: a card added to
    // `passengers.json` has to be read too, and the scan has to keep resolving
    // the lookup that reads it — which is why the file the read lives in is
    // named as well.
    const deck = Object.keys(passengersData.passengers)
    const leaves = deck.flatMap((id) =>
      ['title', 'prompt', 'goodChoice', 'badChoice'].map((line) => `passengers.${id}.${line}`),
    )

    expect(leaves).toHaveLength(40)
    expect(usage.unread.filter((leaf) => leaf.startsWith('passengers.'))).toEqual([])
    expect(usage.dynamicRoots.get('passengers')).toMatch(/CharterScreen\.tsx$/)
  })

  it('reads the catalog through a scan that can fail', () => {
    // Sanity: the scan is looking at real files and finding real readers.
    expect(usage.leaves.length).toBeGreaterThan(1000)
    expect(usage.read.length).toBeGreaterThan(500)
  })
})
