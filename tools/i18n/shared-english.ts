/**
 * The leaves where English and at least one other language are the same string
 * on purpose. Each group says why; anything not here must differ from English.
 *
 * Two languages sharing a *word* is not the failure the guard is against — a
 * whole line, sentence or namespace copied from the English is — so every entry
 * below has to be one of three things and nothing else:
 *
 * 1. a **name**: a person, a boat, a place, a lineage, which no translator may
 *    rename;
 * 2. a **mark**: a registry code, a unit abbreviation, a figure, or a form made
 *    only of `%{placeholders}`, with no prose in it to translate;
 * 3. a **word the other language already writes that way**: an Italian word the
 *    English keeps, or a word all three languages share.
 *
 * A sentence is none of the three. An English line added here is not an
 * exception but a leak with permission, and nothing downstream would notice it,
 * so the list is reviewed by hand, one entry at a time.
 *
 * The list lives in `tools/` rather than in the guard test because the coverage
 * report reads it too: the report counts, per space, how many leaves copy the
 * English *with* an agreed exception and how many copy it without one, and an
 * agreement that lived in two places would be two different agreements.
 * `tests/unit/catalog-completeness.test.ts` is the guard — it fails on any copy
 * that is not here, and on any entry here that is no longer a real, shared leaf.
 */
export const SHARED_WITH_ENGLISH: ReadonlySet<string> = new Set<string>([
  // — Names: the people, boats, places and lineages of the game.
  'art.alts.titleHero', // "Bragozzo Teresina, Chioggia 1952"
  'osteria.title', // the tavern's name
  'squero.blueprint.yardLocation', // "Squero San Rocco • Chioggia"
  'squero.boatTitle', // 'Bragozzo "Teresina"'
  'squero.yards.bellaria', // "Squero Bellaria": the English keeps the yard's Italian name
  'sailEditor.emblems.heart.origin', // "Madonna della Navicella"
  'sailEditor.emblems.scarpa-sun.origin', // "Pellestrina & Bellaria (1948)"
  'sailEditor.presets.boscolo.family', // 'Boscolo "Anzoletti"'
  'sailEditor.presets.tiozzo.family', // 'Tiozzo "Bragadin"'
  'sailEditor.presets.vianello.name', // "Madonna della Navicella"
  'prep.crewRoster.bepi.name',
  'prep.crewRoster.nina.name',
  'prep.crewRoster.tonino.name',

  // — Marks: registry codes, unit abbreviations and figures. There is no prose
  //   in them to translate, and each abbreviation is the one that language
  //   prints.
  'prep.crewRegisterCode', // "ARMO // N. 1952"
  'sea.routePlanCode', // "REG. MARE // 1952"
  'squero.diagnostics.daysShort', // "d" / "gg"
  'sailEditor.pointsUnit', // "pts" / "pti"
  'market.buyerSpecs.chioggia.multiplier', // "x1.00 base"

  // — Forms that are only placeholders: no word of their own to translate.
  'logbook.templates.log.event.generic', // "%{date}. %{text}" — the envelope for player prose

  // — Italian words the English keeps: the game's own vocabulary, left in
  //   Italian in the English catalog on purpose.
  'common.cambiali',
  'dawn.windDirections.bora',
  'dawn.windDirections.garbino',
  'dawn.windDirections.levante',
  'dawn.windDirections.maestrale',
  'dawn.windDirections.ostria',
  'dawn.windDirections.ponente',
  'dawn.windDirections.tramontana',
  'weather.bora_1',
  'weather.bora_2',
  'weather.maestrale_2',
  'land.squeroTitle', // "Squero"
  'logbook.accounts.lire',
  'logbook.creditors.pescheria',
  'logbook.creditors.squero',
  'logbook.reputation.capitaneria',
  'logbook.reputation.pescheria',
  'logbook.reputation.squero',
  'market.sidebarTitle', // "Pescheria"
  'osteria.trumpLabel', // "Briscola:" — the game's name, not a label to translate

  // — Words all three languages already write the same way. These are the only
  //   entries that are neither names nor marks, and each one is the other
  //   language's *own* word: Italian spells "base", "era" and "morale" exactly
  //   as the English does, so there is nothing to translate them to. A borrowing
  //   counts only where that catalog already uses it — "Slot" next to its own
  //   "Slot Vuoto" — and never to excuse an English sentence left standing.
  'harbor.marketBaseHeader', // "Base"
  'logbook.tabs.species', // "fauna" / "Fauna"
  'nav.morale', // "Morale" / "Moral"
  'prep.provisionsStandard', // "Standard" — the Italian adjective
  'save.slotLabel', // "Slot" / "Ranura"
  'title.eras.e3', // "Era III — Hotel (1972)": "Hotel" is the same word in all three
])
