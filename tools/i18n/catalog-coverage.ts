/**
 * Catalog coverage by space: where the copy is, and how much of it is carried.
 *
 * `validate-rules` guards the numbers, `catalog-completeness` guards the three
 * languages, and `catalog-usage` guards that every leaf has a reader. None of
 * them answers the question this report answers: *where* is the catalog big, and
 * how is the copy in each space actually reached? A namespace of forty leaves
 * read by one computed lookup and a namespace of forty leaves named one by one
 * are both green, and they are not the same risk — the second one breaks the
 * build the day a key is renamed, the first one grows quietly, because a leaf
 * added inside a subtree a component reads by a computed key is "read" from the
 * moment it exists.
 *
 * The report is generated (`npm run catalog:coverage`), not written by hand:
 * `tests/unit/catalog-coverage.test.ts` regenerates it and fails if the file on
 * disk and the scan disagree, so the numbers can only ever be as old as the
 * last test run. The three buckets are the guard's own:
 *
 *   - **estática** — a source file names the leaf: `strings.land.title`, an
 *     alias of it, or a string literal that is the leaf's own path.
 *   - **calculada** — no static reader, but a *declared* computed lookup covers
 *     its subtree: `strings.species[id]`, `Object.entries(t.eras)`.
 *   - **reservada** — neither, and kept anyway with a written reason. The guard
 *     had such a list until §5.17's charter quay arrived; today it is empty by
 *     construction, and a leaf landing here is the leak the guard fails on.
 *
 * The three buckets say how a leaf is *read*; they say nothing about whether the
 * Spanish or the Italian line is actually a translation. `shared-english.ts`
 * holds the leaves where the three languages legitimately coincide, and
 * `language-usage.ts` measures against it, so every space also carries a column
 * per language: how many of its leaves are the English string in `it` or `es`
 * with an agreed exception behind them, and how many copy the English with
 * nothing agreed at all — the second number is the one the guard fails on, and
 * the section below names those leaves one by one.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { catalogUsage, type CatalogUsage } from './catalog-usage.js'
import {
  DEFAULT_ROOT_BUDGET,
  READ_BY_COMPUTED_KEY,
  ROOT_BUDGETS,
  budgetFor,
} from './computed-reads.js'
import { languageUsage, type LanguageUsage } from './language-usage.js'

/** How a leaf is reached. */
export type LeafUsage = 'static' | 'computed' | 'reserved'

/** One space of the catalog — a top-level key, or one of its children. */
export interface SpaceCoverage {
  /** `logbook` for a top-level space, `logbook.chronicle` for a sub-space. */
  space: string
  leaves: number
  static: number
  computed: number
  reserved: number
  /** Lines that are the English one in `it` with nothing agreed about it. */
  copiedIt: number
  /** The same in `es`. */
  copiedEs: number
  /** Leaves of this space English shares with another language by agreement. */
  agreed: number
}

/** A computed lookup, and what its subtree actually carries. */
export interface RootCoverage {
  /** The subtree the lookup covers, as declared in `computed-reads.ts`. */
  root: string
  /** The lookup itself, in `Component: expression` form. */
  lookup: string
  /** The file the scan found computing the key. */
  file: string
  /** Leaves in the subtree, whether or not something else reads them. */
  leaves: number
  /** Of those, the ones no source file names: what the lookup is carrying. */
  computedOnly: number
  /** What `computed-reads.ts` allows this lookup to carry on its own. */
  budget: number
  /** Budget minus what it carries: negative is the alarm, 0 is no room left. */
  headroom: number
  /** The content that justifies a budget above the default, when there is one. */
  reason?: string
}

export interface CatalogCoverage {
  /** The language half: copies, the agreed list, and the agreements gone stale. */
  language: LanguageUsage
  totals: SpaceCoverage
  /** Every top-level space, largest first. */
  spaces: SpaceCoverage[]
  /** Second-level spaces, largest first — where a namespace hides its bulk. */
  subSpaces: SpaceCoverage[]
  /** Every declared computed lookup, by how much it alone carries. */
  roots: RootCoverage[]
  /** The roots carrying more than their budget, worst first. */
  overBudget: RootCoverage[]
  /** The leaves in no bucket but the third. Empty unless the guard is failing. */
  reserved: string[]
  /** Computed lookups the scan found but nobody declared. */
  undeclared: string[]
}

/** The report's own path, relative to the repository root. */
export const REPORT_PATH = 'COBERTURA_CATALOGO.md'

/**
 * Sub-spaces smaller than this are left out of their table.
 *
 * They are not hidden by it — the top-level table counts every leaf and the
 * roots table lists every computed lookup — but a four-leaf sub-space is a
 * detail of a card (`passengers.priest`), and fifty of them bury the spaces
 * where a namespace actually keeps its bulk. The heading prints this number, so
 * the threshold cannot go stale behind the prose.
 */
const SUB_SPACE_MIN = 8

/** Grouped thousands, without `toLocaleString`'s locale-dependent separators. */
function count(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

/** The space a leaf belongs to at `depth` segments (`1` top level, `2` below). */
function spaceOf(leaf: string, depth: number): string {
  return leaf.split('.').slice(0, depth).join('.')
}

/** Classify one leaf, in the guard's own order: static wins, then computed. */
function classify(leaf: string, read: ReadonlySet<string>, roots: readonly string[]): LeafUsage {
  if (read.has(leaf)) {
    return 'static'
  }

  return roots.some((root) => leaf.startsWith(`${root}.`)) ? 'computed' : 'reserved'
}

/** A space with nothing in it yet. */
function emptyRow(space: string): SpaceCoverage {
  return {
    space,
    leaves: 0,
    static: 0,
    computed: 0,
    reserved: 0,
    copiedIt: 0,
    copiedEs: 0,
    agreed: 0,
  }
}

/**
 * The language half, rolled up to the same spaces as the leaves.
 *
 * Keyed by the same `spaceOf` the bucket table uses, so a copy lands in the row
 * of the space that holds it: the two halves of the report cannot disagree about
 * where a leaf lives.
 */
function languageBySpace(
  language: LanguageUsage,
  depth: number,
): Map<string, { copiedIt: number; copiedEs: number; agreed: number }> {
  const bySpace = new Map<string, { copiedIt: number; copiedEs: number; agreed: number }>()
  const rowFor = (space: string): { copiedIt: number; copiedEs: number; agreed: number } => {
    const row = bySpace.get(space) ?? { copiedIt: 0, copiedEs: 0, agreed: 0 }
    bySpace.set(space, row)

    return row
  }

  for (const copy of language.copies) {
    const row = rowFor(spaceOf(copy.path, depth))
    if (copy.lang === 'it') {
      row.copiedIt += 1
    } else {
      row.copiedEs += 1
    }
  }

  for (const path of language.shared) {
    rowFor(spaceOf(path, depth)).agreed += 1
  }

  return bySpace
}

/** Roll a set of leaves up into spaces at one depth. */
function spacesAt(
  leaves: readonly string[],
  read: ReadonlySet<string>,
  roots: readonly string[],
  depth: number,
  language: LanguageUsage,
): SpaceCoverage[] {
  const spaces = new Map<string, SpaceCoverage>()
  const languageRows = languageBySpace(language, depth)

  for (const leaf of leaves) {
    const space = spaceOf(leaf, depth)
    const row = spaces.get(space) ?? emptyRow(space)
    const usage = classify(leaf, read, roots)

    row.leaves += 1
    row[usage === 'static' ? 'static' : usage === 'computed' ? 'computed' : 'reserved'] += 1
    spaces.set(space, row)
  }

  for (const [space, row] of spaces) {
    const languageRow = languageRows.get(space)

    if (languageRow !== undefined) {
      row.copiedIt = languageRow.copiedIt
      row.copiedEs = languageRow.copiedEs
      row.agreed = languageRow.agreed
    }
  }

  return [...spaces.values()].sort((a, b) => b.leaves - a.leaves || a.space.localeCompare(b.space))
}

/**
 * The language half, named leaf by leaf.
 *
 * A count per space says where the English is standing in; this is the part that
 * shows *which* line, because "twelve copies" becomes something someone can act
 * on only once they can read the twelve. The agreed exceptions are listed by
 * space as well, so a reader asking why a line is English in Italian finds the
 * answer here instead of having to open the guard.
 */
function languageSection(coverage: CatalogCoverage): string[] {
  const { language } = coverage
  const lines: string[] = []
  const agreedBySpace = new Map<string, string[]>()

  for (const path of language.shared) {
    const space = spaceOf(path, 1)
    agreedBySpace.set(space, [...(agreedBySpace.get(space) ?? []), path])
  }

  lines.push('## Idioma: qué línea es la inglesa')
  lines.push('')
  lines.push(
    '`catalog-completeness.test.ts` exige que cada hoja italiana y española **difiera** de la inglesa salvo donde [shared-english.ts](tools/i18n/shared-english.ts) lo permite por escrito. Esto es esa misma medida leída como mapa: primero las copias —el inglés en `it` o `es` sin excepción— y después las excepciones que hoy están en vigor, con las que ya no describen nada aparte.',
  )
  lines.push('')

  if (language.copies.length === 0) {
    lines.push(
      `**Ninguna hoja copia el inglés sin acuerdo:** 0 en \`it\` y 0 en \`es\`. Las ${count(language.shared.length)} hojas compartidas que cuentan las columnas \`acordadas\` son las que la lista escrita justifica.`,
    )
    lines.push('')
  } else {
    lines.push(
      `**${count(language.copies.length)} hoja(s) copian el inglés sin excepción acordada** — ${count(language.byLanguage.it)} en \`it\` y ${count(language.byLanguage.es)} en \`es\` — y \`catalog-completeness.test.ts\` está fallando:`,
    )
    lines.push('')
    lines.push('| idioma | hoja | línea copiada |')
    lines.push('| --- | --- | --- |')
    for (const copy of language.copies) {
      lines.push(`| \`${copy.lang}\` | \`${copy.path}\` | “${copy.value}” |`)
    }
    lines.push('')
    lines.push(
      'Cada una es una traducción que falta, o una excepción que falta aprobar en [shared-english.ts](tools/i18n/shared-english.ts) con su motivo. No hay tercera salida.',
    )
    lines.push('')
  }

  lines.push(
    `La lista acordada tiene **${count(language.shared.length)}** hojas compartidas. Por espacio —sobre el total de hojas del espacio—:`,
  )
  lines.push('')
  lines.push('| espacio | acordadas | hojas | hojas acordadas |')
  lines.push('| --- | --: | --: | --- |')
  for (const row of coverage.spaces) {
    if (row.agreed === 0) {
      continue
    }

    lines.push(
      `| \`${row.space}\` | ${count(row.agreed)} | ${count(row.leaves)} | ${(agreedBySpace.get(row.space) ?? []).map((path) => `\`${path}\``).join(', ')} |`,
    )
  }
  const noAgreement = coverage.spaces.filter((row) => row.agreed === 0)

  if (noAgreement.length > 0) {
    lines.push('')
    lines.push(
      `Los espacios sin ninguna hoja acordada (${count(noAgreement.length)} de ${count(coverage.spaces.length)}) se leen enteros como traducción: ${noAgreement.map((row) => `\`${row.space}\``).join(', ')}.`,
    )
  }
  lines.push('')

  if (language.stale.length > 0) {
    lines.push(
      `> Aviso: ${count(language.stale.length)} entrada(s) de la lista acordada ya no describen una hoja compartida (${language.stale.map((path) => `\`${path}\``).join(', ')}); \`catalog-completeness.test.ts\` está fallando y hay que podarlas.`,
    )
    lines.push('')
  }

  return lines
}

/**
 * The whole report, as data.
 *
 * Takes the scan as an argument so a test can feed it a fixture; every caller in
 * the repository passes the real one.
 */
export function coverageOf(usage: CatalogUsage = catalogUsage()): CatalogCoverage {
  const read = new Set(usage.read)
  const roots = [...usage.dynamicRoots.keys()].sort()
  const language = languageUsage()
  const spaces = spacesAt(usage.leaves, read, roots, 1, language)
  const totals = spaces.reduce<SpaceCoverage>(
    (total, row) => ({
      space: 'total',
      leaves: total.leaves + row.leaves,
      static: total.static + row.static,
      computed: total.computed + row.computed,
      reserved: total.reserved + row.reserved,
      copiedIt: total.copiedIt + row.copiedIt,
      copiedEs: total.copiedEs + row.copiedEs,
      agreed: total.agreed + row.agreed,
    }),
    emptyRow('total'),
  )

  const rootRows: RootCoverage[] = roots.map((root) => {
    const leaves = usage.leaves.filter((leaf) => leaf.startsWith(`${root}.`))
    const computedOnly = leaves.filter((leaf) => !read.has(leaf)).length
    const budget = budgetFor(root)
    const reason = ROOT_BUDGETS.find((entry) => entry.root === root)?.reason

    return {
      root,
      lookup: READ_BY_COMPUTED_KEY.get(root) ?? '(sin declarar)',
      file: usage.dynamicRoots.get(root) ?? '',
      leaves: leaves.length,
      computedOnly,
      budget,
      headroom: budget - computedOnly,
      ...(reason === undefined ? {} : { reason }),
    }
  })

  return {
    language,
    totals,
    spaces,
    subSpaces: spacesAt(usage.leaves, read, roots, 2, language).filter(
      (row) => row.leaves >= SUB_SPACE_MIN,
    ),
    roots: rootRows.sort(
      (a, b) =>
        b.computedOnly - a.computedOnly || b.leaves - a.leaves || a.root.localeCompare(b.root),
    ),
    overBudget: rootRows
      .filter((row) => row.headroom < 0)
      .sort((a, b) => a.headroom - b.headroom || a.root.localeCompare(b.root)),
    reserved: usage.unread,
    undeclared: roots.filter((root) => !READ_BY_COMPUTED_KEY.has(root)),
  }
}

/** The language cells of a space: how much of it is English on purpose, or not. */
function languageCells(row: SpaceCoverage): string {
  return `${count(row.copiedIt)} | ${count(row.copiedEs)} | ${count(row.agreed)}`
}

/** A markdown table row for one space. */
function spaceRow(row: SpaceCoverage, share: number): string {
  const cells = [
    count(row.leaves),
    count(row.leaves * 3),
    count(row.static),
    count(row.computed),
    count(row.reserved),
  ]

  return `| \`${row.space}\` | ${cells.join(' | ')} | ${share.toFixed(1)} % | ${languageCells(row)} |`
}

/** The report as markdown, exactly as the file on disk holds it. */
export function renderCoverage(coverage: CatalogCoverage): string {
  const { totals } = coverage
  const share = (value: number): number => (totals.leaves === 0 ? 0 : (value / totals.leaves) * 100)
  const lines: string[] = []

  lines.push('# Cobertura del catálogo, por espacio')
  lines.push('')
  lines.push(
    'Generado por `npm run catalog:coverage` ([tools/i18n/catalog-coverage.ts](tools/i18n/catalog-coverage.ts)); `tests/unit/catalog-coverage.test.ts` lo regenera y falla si este archivo y el escáner se separan, así que los números son tan viejos como la última pasada de tests. No se edita a mano.',
  )
  lines.push('')
  lines.push('**Las tres columnas.** Cada hoja del catálogo inglés cae en una sola:')
  lines.push('')
  lines.push(
    '- **estática** — un archivo de `src` nombra la hoja (`strings.land.title`, un alias suyo, o un literal que es el camino de la hoja).',
  )
  lines.push(
    '- **calculada** — ningún lector la nombra, pero una consulta en tiempo de ejecución **declarada** cubre su subárbol (`strings.species[id]`, `Object.entries(t.eras)`).',
  )
  lines.push(
    '- **reservada** — ni una cosa ni la otra, con el motivo escrito. Hoy está vacía por construcción: la guarda no admite reservas desde que la pantalla de pasajeros (§5.17) llegó, así que una hoja aquí es la fuga que `catalog-usage.test.ts` hace fallar.',
  )
  lines.push('')
  lines.push(
    `El **×3** es que cada hoja existe en tres idiomas: son las cadenas que hay que mantener, no las claves. Que existan en tres no dice que las tres estén traducidas: eso lo miden las columnas de idioma de cada tabla y la sección *Idioma: qué línea es la inglesa*.`,
  )
  lines.push('')
  lines.push('## Resumen')
  lines.push('')
  lines.push(
    `- Hojas del catálogo: **${count(totals.leaves)}** (${count(totals.leaves * 3)} cadenas).`,
  )
  lines.push(
    `- Leídas de forma estática: **${count(totals.static)}** (${share(totals.static).toFixed(1)} %).`,
  )
  lines.push(
    `- Cubiertas por una clave calculada declarada: **${count(totals.computed)}** (${share(totals.computed).toFixed(1)} %), en ${count(coverage.roots.length)} raíces.`,
  )
  lines.push(
    `- Raíces por encima de su presupuesto: **${count(coverage.overBudget.length)}** (el tope está en [computed-reads.ts](tools/i18n/computed-reads.ts)).`,
  )
  lines.push(`- Reservadas con motivo: **${count(totals.reserved)}**.`)
  lines.push(
    `- Sin lector y sin motivo: **${count(coverage.reserved.length)}** ${coverage.reserved.length === 0 ? '' : `— ${coverage.reserved.slice(0, 5).join(', ')}`}`.trimEnd(),
  )
  lines.push(
    `- Copian el inglés sin excepción acordada: **${count(totals.copiedIt + totals.copiedEs)}** ` +
      `(${count(totals.copiedIt)} en \`it\`, ${count(totals.copiedEs)} en \`es\`).`,
  )
  lines.push(
    `- Comparten el inglés con una excepción escrita ([shared-english.ts](tools/i18n/shared-english.ts)): **${count(totals.agreed)}** hojas.`,
  )
  lines.push('')
  lines.push('## Por espacio')
  lines.push('')
  lines.push(
    'Las tres últimas columnas son la mitad de idioma: `it = en` y `es = en` cuentan las hojas de ese espacio cuya línea italiana o española es **la inglesa** sin una excepción acordada detrás — lo que `catalog-completeness.test.ts` hace fallar — y `acordadas` cuenta las que sí están en [shared-english.ts](tools/i18n/shared-english.ts). Se miden sobre las hojas del espacio, así que una hoja copiada en los dos idiomas cuenta en las dos columnas.',
  )
  lines.push('')
  lines.push(
    '| espacio | hojas | ×3 | estáticas | calculadas | reservadas | % estáticas | it = en | es = en | acordadas |',
  )
  lines.push('| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: |')
  for (const row of coverage.spaces) {
    lines.push(spaceRow(row, share(row.static)))
  }
  lines.push(spaceRow({ ...totals, space: 'total' }, share(totals.static)))
  lines.push('')
  lines.push(`## Por subespacio (los de ${count(SUB_SPACE_MIN)} hojas o más, de mayor a menor)`)
  lines.push('')
  lines.push(
    '| subespacio | hojas | ×3 | estáticas | calculadas | reservadas | it = en | es = en | acordadas |',
  )
  lines.push('| --- | --: | --: | --: | --: | --: | --: | --: | --: |')
  for (const row of coverage.subSpaces) {
    lines.push(
      `| \`${row.space}\` | ${count(row.leaves)} | ${count(row.leaves * 3)} | ${count(row.static)} | ${count(row.computed)} | ${count(row.reserved)} | ${languageCells(row)} |`,
    )
  }
  lines.push('')
  lines.push(...languageSection(coverage))
  lines.push('## Lectores calculados: qué carga cada uno')
  lines.push('')
  lines.push(
    '`hojas` es el tamaño del subárbol; `sólo por cálculo` son las hojas de ese subárbol que ningún archivo nombra, es decir las que esa única línea está sosteniendo. **El presupuesto se mide sobre esa segunda cifra** y `holgura` es lo que le queda: `⚠` marca las raíces sin holgura (`0`) y `⚠⚠` las que ya lo pasaron. Ordenado por la segunda columna.',
  )
  lines.push('')
  lines.push(
    '| | raíz | hojas | sólo por cálculo | presupuesto | holgura | declarada como | archivo |',
  )
  lines.push('| --- | --- | --: | --: | --: | --: | --- | --- |')
  for (const root of coverage.roots) {
    const mark = root.headroom < 0 ? '⚠⚠' : root.headroom === 0 ? '⚠' : ''

    lines.push(
      `| ${mark} | \`${root.root}\` | ${count(root.leaves)} | ${count(root.computedOnly)} | ${count(root.budget)} | ${count(root.headroom)} | \`${root.lookup}\` | \`${root.file}\` |`,
    )
  }
  lines.push('')

  const heaviest = coverage.roots.filter((root) => root.computedOnly >= 10).slice(0, 5)
  const biggest = coverage.spaces.slice(0, 3)

  lines.push('## Dónde puede crecer copy sin lector')
  lines.push('')
  lines.push(
    `**Nada está sin leer hoy:** las reservadas son ${count(totals.reserved)}, así que no hay copy huérfana. El riesgo que este informe mide no es ese, sino el otro: dónde una hoja *nueva* entra ya leída.`,
  )
  lines.push('')
  if (heaviest.length > 0) {
    lines.push('Las raíces calculadas que más hojas sostienen solas:')
    lines.push('')
    for (const root of heaviest) {
      lines.push(
        `- \`${root.root}\` — ${count(root.computedOnly)} hojas sin lector estático, cubiertas por \`${root.lookup}\` (${root.file}).`,
      )
    }
    lines.push('')
    lines.push(
      'Una hoja añadida dentro de cualquiera de esos subárboles cuenta como leída el día que nace, sin que nadie toque una pantalla: eso es lo que la guarda no puede distinguir y lo que conviene mirar cuando alguna de esas raíces crece.',
    )
    lines.push('')
  }
  if (biggest.length > 0) {
    lines.push(
      `Los espacios más grandes son ${biggest.map((row) => `\`${row.space}\` (${count(row.leaves)})`).join(', ')}: ahí es donde más caro sale una clave huérfana, porque cada una son tres cadenas.`,
    )
    lines.push('')
  }
  lines.push('## Presupuesto de los lectores calculados')
  lines.push('')
  lines.push(
    `Cada lector calculado puede sostener **${count(DEFAULT_ROOT_BUDGET)}** hojas sin holgura, salvo los que se nombran abajo porque su tamaño lo pone el contenido y no la interfaz. El umbral y sus excepciones viven en un solo sitio ([computed-reads.ts](tools/i18n/computed-reads.ts)) y \`tests/unit/catalog-coverage.test.ts\` falla si alguna raíz lo pasa: crecer dentro de un lector calculado es una decisión, no un accidente.`,
  )
  lines.push('')
  if (coverage.overBudget.length > 0) {
    lines.push(
      `**⚠ ${count(coverage.overBudget.length)} raíz(es) por encima del presupuesto** — copy que entró ya leída:`,
    )
    lines.push('')
    for (const root of coverage.overBudget) {
      lines.push(
        `- \`${root.root}\`: ${count(root.computedOnly)} hojas y un presupuesto de ${count(root.budget)} (${count(-root.headroom)} de más). Mueve las hojas a un lector estático o sube el presupuesto con su motivo en \`computed-reads.ts\`.`,
      )
    }
    lines.push('')
  }
  if (ROOT_BUDGETS.length > 0) {
    lines.push('Las excepciones, y el contenido que las justifica:')
    lines.push('')
    for (const entry of ROOT_BUDGETS) {
      lines.push(`- \`${entry.root}\` — ${count(entry.budget)} hojas. ${entry.reason}.`)
    }
    lines.push('')
  }
  const tightest = coverage.roots
    .filter((root) => root.headroom >= 0)
    .sort((a, b) => a.headroom - b.headroom || b.computedOnly - a.computedOnly)
    .slice(0, 4)

  if (tightest.length > 0) {
    lines.push(
      `Los que se llenan antes: ${tightest.map((root) => `\`${root.root}\` (${count(root.computedOnly)}/${count(root.budget)})`).join(', ')}. Una hoja nueva dentro de cualquiera de ellos pone la guarda en rojo hasta que alguien decida qué es esa copy.`,
    )
    lines.push('')
  }
  if (coverage.undeclared.length > 0) {
    lines.push(
      `> Aviso: hay ${count(coverage.undeclared.length)} lector(es) calculado(s) sin declarar (${coverage.undeclared.map((root) => `\`${root}\``).join(', ')}); \`catalog-usage.test.ts\` está fallando.`,
    )
    lines.push('')
  }

  return `${lines.join('\n')}\n`
}

function main(): void {
  const coverage = coverageOf()
  const markdown = renderCoverage(coverage)
  const path = join(process.cwd(), REPORT_PATH)

  if (process.argv.includes('--check')) {
    const current = existsSync(path) ? readFileSync(path, 'utf8') : ''

    if (current !== markdown) {
      console.error(`${REPORT_PATH} está desactualizado: ejecuta npm run catalog:coverage`)
      process.exit(1)
    }

    console.log(
      `${REPORT_PATH} al día — ${count(coverage.totals.leaves)} hojas, ${count(coverage.totals.reserved)} reservadas, ` +
        `${count(coverage.language.copies.length)} copias del inglés sin acuerdo`,
    )
    return
  }

  writeFileSync(path, markdown)
  console.log(
    `escrito ${REPORT_PATH} — ${count(coverage.totals.leaves)} hojas (${count(coverage.totals.leaves * 3)} cadenas), ` +
      `${count(coverage.totals.static)} estáticas, ${count(coverage.totals.computed)} calculadas, ${count(coverage.totals.reserved)} reservadas, ` +
      `${count(coverage.language.shared.length)} compartidas con el inglés por acuerdo`,
  )

  // Warnings, not failures: the file has to be written for the guards to be able
  // to compare it, and the two guard tests are the gates that fail. Printing
  // them here is what makes the overrun visible on the run that caused it.
  if (coverage.overBudget.length > 0) {
    console.warn(
      `⚠ ${count(coverage.overBudget.length)} raíz(es) por encima de su presupuesto: ` +
        coverage.overBudget
          .map((root) => `${root.root} ${root.computedOnly}/${root.budget}`)
          .join(', '),
    )
  }

  if (coverage.language.copies.length > 0) {
    console.warn(
      `⚠ ${count(coverage.language.copies.length)} hoja(s) copian el inglés sin excepción acordada: ` +
        coverage.language.copies.map((copy) => `${copy.lang}:${copy.path}`).join(', '),
    )
  }

  if (coverage.language.stale.length > 0) {
    console.warn(
      `⚠ ${count(coverage.language.stale.length)} excepción(es) acordada(s) ya no describen una hoja compartida: ` +
        coverage.language.stale.join(', '),
    )
  }
}

if (process.argv[1]?.endsWith('catalog-coverage.ts')) {
  main()
}
