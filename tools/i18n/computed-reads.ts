/**
 * Every catalog subtree a component reads by a key computed at runtime.
 *
 * `catalog-usage.ts` finds these whether or not they are written down, so a new
 * one fails the guard until it is declared here — that is what stops
 * `Object.values(strings.something)` from quietly turning a whole dead subtree
 * into a read one. The value is the lookup that reads it, in the form
 * `Component: expression`, because the point of the declaration is that a human
 * can go and check the line rather than trust the root's name.
 *
 * The map lives in `tools/` beside the scanner, not in the guard test, because
 * the coverage report prints it: a reader of the report should see *which* line
 * covers the leaves a space counts as read, and the list has to be the same one
 * the guard checks. `tests/unit/catalog-usage.test.ts` asserts it matches what
 * the scan actually finds, in both directions.
 *
 * The file also carries what each of those lookups may hold (see the budgets at
 * the bottom), because a declared computed read is the one place in the catalog
 * where copy can grow without anybody touching a screen: a leaf added inside a
 * covered subtree is read the day it is born.
 */
export const READ_BY_COMPUTED_KEY: ReadonlyMap<string, string> = new Map<string, string>([
  ['art.alts', 'EventModal: art.alts[event.kind]'],
  ['common.phases', 'LogbookToday: common.phases[game.phase]'],
  ['common.seasons', 'LogbookToday: common.seasons[game.date.season]'],
  ['dawn.windDirections', 'NavalLabScreen: dawn.windDirections[wind]'],
  ['harbor.barStatuses', 'HarborScreen: harbor.barStatuses[hydro.status]'],
  ['harbor.tidePhases', 'HarborScreen: harbor.tidePhases[hydro.tidePhase]'],
  ['harbor.trends', 'HarborScreen: harbor.trends[quote.trend]'],
  ['knowledge', 'LogbookKnowledgeAside: knowledge[cardId]'],
  ['logbook.boat', 'LogbookBoat: t[scar.component as keyof typeof t]'],
  ['logbook.boat.causes', 'LogbookBoat: t.causes[scar.cause]'],
  ['logbook.boat.heirlooms', 'LogbookBoat: t.heirlooms[heirloomKey]'],
  ['logbook.boat.severities', 'LogbookBoat: t.severities[scar.severity]'],
  ['logbook.chronicle.eras', 'LogbookChronicle: Object.entries(t.eras)'],
  ['logbook.chronicle.owners', 'LogbookChronicle: t.owners[entry.owner]'],
  ['logbook.creditors', 'LogbookAccounts: t.creditors[note.creditor]'],
  ['logbook.family.promiseStatuses', 'LogbookFamily: t.promiseStatuses[status]'],
  ['logbook.family.promises', 'LogbookFamily: t.promises[promiseId]'],
  ['logbook.reputation', 'CharterScreen: logbook.reputation[faction]'],
  ['logbook.templates', 'i18n/index: logbook.templates[entry.templateKey]'],
  ['market.buyers', 'MarketScreen: market.buyers[buyer]'],
  ['nav.eras', 'HarborScreen: nav.eras[game.era]'],
  ['navalLab.eras', 'NavalLabScreen: navalLab.eras[era]'],
  ['osteria.rumors', 'core/tavern/rumors: osteria.rumors[id]'],
  ['passengers', 'CharterScreen: passengers[id], the ten-card deck of §5.17'],
  ['prep.crewRoster', 'LogbookFamily: prep.crewRoster[id]'],
  ['prep.zones', 'LogbookToday: prep.zones[game.sortie.zone]'],
  ['sailEditor.emblems', 'SqueroBlueprint: sailEditor.emblems[symbolId]'],
  ['sailEditor.palette', 'SqueroBlueprint: sailEditor.palette[baseId]'],
  ['sailEditor.patterns', 'SailEditorScreen: sailEditor.patterns[pattern.id]'],
  ['sailEditor.presets', 'SailEditorScreen: sailEditor.presets[preset.id]'],
  ['sea.depthSummaries', 'SeaTableScreen: sea.depthSummaries[depth]'],
  ['sea.depths', 'SeaTableScreen: sea.depths[depth]'],
  ['sea.headingSummaries', 'SeaTableScreen: sea.headingSummaries[heading]'],
  ['sea.headings', 'SeaTableScreen: sea.headings[heading]'],
  ['sea.trimSummaries', 'SeaTableScreen: sea.trimSummaries[trim]'],
  ['sea.trims', 'SeaTableScreen: sea.trims[trim]'],
  ['settlement.seasonalInterludes', 'SettlementScreen: seasonalInterludes[season]'],
  ['species', 'i18n/index: species[fish.id]'],
  ['squero.workModes', 'i18n/index: squero.workModes[mode]'],
  ['title.eras', 'TitleScreen: title.eras[era]'],
  ['weather', 'NavalLabScreen: weather[cardId]'],
])

/**
 * How many leaves a computed lookup may carry on its own, when the root is not
 * named below.
 *
 * A budget is measured against the leaves a subtree has and *no source file
 * names* — the ones that lookup alone is holding. A root can be as large as its
 * content wants as long as something reads the leaves one by one; what is being
 * capped here is the copy that would enter the catalog already read.
 *
 * 24 is a decision, not a measurement: it sits above every root that is a
 * by-product of the UI indexing its own list (`prep.zones`, `market.buyers`,
 * `sea.depths`) and below the content tables, which are named below with the
 * reason they are bigger. Raising it is the one edit this file does not make on
 * its own — and it should not be raised to make a failure go away: a root that
 * outgrows its budget is a root where nobody decided what the copy is for.
 */
export const DEFAULT_ROOT_BUDGET = 24

/** One declared budget: the root, what it may carry, and why that size is fine. */
export interface RootBudget {
  readonly root: string
  /** The most leaves that root may carry with no static reader. */
  readonly budget: number
  /** The content that justifies it, so the number can be checked. */
  readonly reason: string
}

/**
 * The roots allowed to carry more than the default, and why.
 *
 * Each one is a table of content rather than a screen's own indexing, which is
 * the difference the budgets exist to draw: §9.3 writes 24 knowledge cards,
 * §9.7 the logbook's templates and §5.17 the ten passenger cards, and in all
 * three the count is the content's, not the UI's. Every budget here equals what
 * the content declares today, so the next card of any of those tables is a
 * deliberate edit to this line rather than a silent leaf.
 *
 * `budgetFor` is the only reader, and `tests/unit/catalog-coverage.test.ts`
 * requires every root named here to be a real computed read, and every budget to
 * be above the default — an exception that no longer is one has to be pruned.
 */
export const ROOT_BUDGETS: readonly RootBudget[] = [
  {
    root: 'knowledge',
    budget: 72,
    reason: '§9.3: 24 cartas × nombre, descripción y efecto',
  },
  {
    root: 'logbook.templates',
    budget: 48,
    reason: '§9.7: una plantilla por línea, en los tres idiomas',
  },
  {
    root: 'passengers',
    budget: 40,
    reason: '§5.17: diez fichas × título, prompt y las dos decisiones',
  },
]

/** What a computed lookup may carry. The only reader of `ROOT_BUDGETS`. */
export function budgetFor(root: string): number {
  return ROOT_BUDGETS.find((entry) => entry.root === root)?.budget ?? DEFAULT_ROOT_BUDGET
}
