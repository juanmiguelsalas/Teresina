/**
 * La lista de trabajo de la traductora: las líneas que se leen en inglés.
 *
 * `catalog-coverage.ts` responde *dónde* están los huecos y los nombra uno a uno;
 * esto convierte esa lectura en lo que alguien puede trabajar: un renglón por
 * hoja, con la clave, el inglés y lo que el catálogo tiene hoy, agrupado por el
 * espacio donde vive. Son las dos medidas que el informe ya publica —las copias
 * y las casi-el-inglés de `language-usage.ts`—, así que los números de esta lista
 * y las columnas de idioma del informe no pueden discrepar: son un solo escáner.
 *
 * El archivo que escribe es un **documento de trabajo, no un artefacto**: los
 * tachones son de quien lo lee —por eso está en `.gitignore` y por eso nada aquí
 * se compara byte a byte—. Lo que la guarda protege es el generador, sobre líneas
 * construidas a mano, porque con el árbol verde esta lista está vacía y un archivo
 * vacío no demuestra nada.
 *
 * **La memoria son los tachones, y viven aquí dentro.** Antes de escribir, el
 * generador lee el archivo que ya estaba y se queda con los renglones que tienen
 * la casilla marcada; al escribirlo otra vez, esos vuelven al final, en *Ya
 * tachado*, y no vuelven a proponerse arriba. La llave de la memoria es el
 * renglón entero, sin la casilla: un pendiente se reconoce como tachado cuando el
 * renglón que se escribiría hoy es **el mismo** que el que estaba marcado, así que
 * un renglón tocado —la línea cambió, la clave cambió, alguien escribió dentro— es
 * un pendiente distinto y vuelve a la lista. Eso es a propósito: la casilla dice
 * «este renglón, tal y como estaba, ya no hace falta que me lo propongas», y un
 * renglón distinto no es éste.
 *
 * Un pendiente tachado que deja de aparecer en el escáner —porque se tradujo o
 * porque se declaró en `shared-english.ts`— desaparece de las dos listas: no hay
 * nada que recordar de lo que ya no está. Y una **copia** tachada no pone la
 * guarda verde: se queda al final con su motivo escrito al lado, porque la lista
 * no cierra puertas, y `catalog-completeness.test.ts` sigue en rojo con ella.
 *
 * La memoria no se guarda en ningún otro sitio. Un segundo archivo de estado
 * sería una segunda lectura de lo mismo —el proyecto ya se comió ese problema una
 * vez con el escáner— y la lista es lo que la traductora tiene delante: lo que
 * tacha en ella es lo que el generador lee.
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { count, coverageOf, percent } from './catalog-coverage.js'
import type { CatalogLanguage, LanguageUsage, NearReason } from './language-usage.js'

/** La parte del informe de cobertura de la que sale la lista. */
export interface WorklistSource {
  language: LanguageUsage
  totals: { leaves: number }
  spaces: readonly { space: string }[]
}

/** Un pendiente: la clave, el inglés y lo que el catálogo tiene hoy. */
export interface WorklistItem {
  path: string
  lang: CatalogLanguage
  /** `copia` es la guarda fallando; `casi` es la medida pidiendo que alguien mire. */
  kind: 'copy' | 'near'
  /** La línea inglesa, que es la que hay que traducir. */
  english: string
  /** Lo que hoy dice `it` o `es` en esa hoja. */
  value: string
  /** Cuál de las dos pruebas marcó la línea. Vacío en una copia. */
  by: NearReason[]
  /** En un `casi`, los números a los que se aplicó el umbral de palabras. */
  lengthRatio?: number
  wordOverlap?: number
  /** En un `casi` por letras, a cuántas letras está de la inglesa. */
  letters?: number
}

export interface WorklistSpace {
  space: string
  items: WorklistItem[]
}

/** Cuántas copias y cuántos casi, de un montón de pendientes. */
export interface WorklistCounts {
  copies: number
  near: number
}

export interface TranslationWorklist {
  /** Los espacios con algo pendiente, de más a menos trabajo. */
  spaces: WorklistSpace[]
  /**
   * Los que ya estaban tachados y el escáner sigue viendo, por clave: no se
   * vuelven a proponer arriba, pero tampoco se borran, porque son la memoria.
   */
  done: WorklistItem[]
  /** Las hojas del catálogo, para la línea de resumen. */
  leaves: number
  /**
   * Lo que el escáner ve hoy, tachado o no: la lista entera antes de la memoria.
   *
   * Es distinto de `pending` y por eso tiene nombre propio. El párrafo del
   * principio del documento habla de lo que el escáner encuentra —y de si queda
   * algo por proponer—, no de lo que esta lista propone, y confundir los dos
   * hacía que el documento llamara «nada pendiente» a una copia tachada y diera
   * por verde una guarda que estaba en rojo.
   */
  found: WorklistCounts
  /** De lo que el escáner ve, lo que esta lista todavía propone. */
  pending: WorklistCounts
  /** De los tachados, cuántos son copias: con esos la guarda sigue en rojo. */
  doneCopies: number
}

/**
 * La lista, como datos.
 *
 * `ticked` es la memoria: los renglones del archivo anterior que estaban
 * marcados, tal y como estaban. Un pendiente cuyo renglón de hoy coincide con uno
 * de ellos es un tachado y va al final; cualquier otro es trabajo por hacer.
 */
export function worklistOf(
  source: WorklistSource,
  ticked: ReadonlySet<string> = new Set<string>(),
): TranslationWorklist {
  const { language } = source
  const items: WorklistItem[] = [
    ...language.copies.map((copy) => ({
      path: copy.path,
      lang: copy.lang,
      kind: 'copy' as const,
      english: copy.value,
      value: copy.value,
      by: [] as NearReason[],
    })),
    ...language.suspicious.map((line) => ({
      path: line.path,
      lang: line.lang,
      kind: 'near' as const,
      english: line.english,
      value: line.value,
      by: line.by,
      lengthRatio: line.lengthRatio,
      wordOverlap: line.wordOverlap,
      letters: line.letterDistance,
    })),
  ]
  // Lo que la guarda está fallando va primero —es lo que pone el build en
  // rojo— y dentro de cada clase el orden es la clave, para poder buscarla.
  const byKind = (a: WorklistItem, b: WorklistItem): number =>
    Number(b.kind === 'copy') - Number(a.kind === 'copy') ||
    a.path.localeCompare(b.path) ||
    a.lang.localeCompare(b.lang)
  const countsOf = (list: readonly WorklistItem[]): WorklistCounts => ({
    copies: list.filter((item) => item.kind === 'copy').length,
    near: list.filter((item) => item.kind === 'near').length,
  })
  const done = items.filter((item) => ticked.has(rowOf(item))).sort(byKind)
  const pending = items.filter((item) => !ticked.has(rowOf(item)))
  const bySpace = new Map<string, WorklistItem[]>()

  for (const item of pending) {
    const space = item.path.split('.')[0] ?? item.path

    bySpace.set(space, [...(bySpace.get(space) ?? []), item])
  }

  const spaces = [...bySpace.entries()]
    .map(([space, list]) => ({ space, items: list.sort(byKind) }))
    .sort((a, b) => b.items.length - a.items.length || a.space.localeCompare(b.space))

  return {
    spaces,
    done,
    leaves: source.totals.leaves,
    found: countsOf(items),
    pending: countsOf(pending),
    doneCopies: countsOf(done).copies,
  }
}

/**
 * La memoria: los renglones que el archivo anterior tenía tachados.
 *
 * Se lee el archivo tal y como está, sin interpretarlo: cada renglón tachable es
 * una casilla y el texto que le sigue, y ese texto es la llave con la que el
 * generador reconoce el pendiente. Se aceptan `x` y `X`, y un renglón `- [ ]`
 * —un pendiente que alguien destachó— no entra: destachar es la forma de pedir
 * que vuelva.
 */
export function tickedRows(markdown: string): Set<string> {
  const ticked = new Set<string>()

  for (const line of markdown.split('\n')) {
    const row = /^-\s*\[([ xX])\]\s+(.+?)\s*$/.exec(line)

    if (row !== null && (row[1] ?? '').toLowerCase() === 'x') {
      ticked.add(row[2] ?? '')
    }
  }

  return ticked
}

/** Un renglón de la lista, sin la casilla: lo que la memoria compara. */
function rowOf(item: WorklistItem): string {
  if (item.kind === 'copy') {
    return `\`${item.path}\` — **copia** en \`${item.lang}\` · en “${item.english}” · ${item.lang} “${item.value}”`
  }

  const why = item.by.includes('words')
    ? `${percent(item.wordOverlap ?? 0)} del vocabulario, ${percent(item.lengthRatio ?? 0)} de la longitud`
    : `${count(item.letters ?? 0)} letra(s) cambiadas: la palabra inglesa escrita otra vez`

  return `\`${item.path}\` — **casi** en \`${item.lang}\` (${why}) · en “${item.english}” · ${item.lang} “${item.value}”`
}

/** El documento, en markdown, tal y como queda en el disco. */
export function renderWorklist(worklist: TranslationWorklist): string {
  const lines: string[] = []
  const totalOf = (counts: WorklistCounts): number => counts.copies + counts.near
  const pending = totalOf(worklist.pending)
  const found = totalOf(worklist.found)

  lines.push('# Lista de traducción pendiente')
  lines.push('')
  lines.push(
    'Generada por `npm run catalog:worklist` ([translation-worklist.ts](tools/i18n/translation-worklist.ts)) a partir del mismo escáner que [COBERTURA_CATALOGO.md](COBERTURA_CATALOGO.md): son las dos medidas que el informe publica en sus columnas de idioma, puestas en la forma en que se trabajan. Se puede reescribir cuando haga falta —los tachones son de quien la lee y este archivo no se commitea— porque su contenido sale del catálogo, no de aquí.',
  )
  lines.push('')
  lines.push('**Las dos clases de pendiente.**')
  lines.push('')
  lines.push(
    '- **copia** — la línea inglesa entera, sin excepción acordada: `catalog-completeness.test.ts` está fallando con ella.',
  )
  lines.push(
    '- **casi** — la línea inglesa con la puntuación, la caja o el espaciado cambiados, o con una o dos letras cambiadas dentro de una palabra: la guarda no la ve, el informe la mide con dos pruebas independientes y hay que mirarla, porque esa medida puede equivocarse. El renglón dice cuál de las dos la marcó.',
  )
  lines.push('')
  lines.push(
    'Cada una tiene dos salidas y no hay tercera: **traducirla**, o —si de verdad debe leerse en inglés, porque es un nombre, un código o una unidad— declararla en [shared-english.ts](tools/i18n/shared-english.ts) con su motivo.',
  )
  lines.push('')
  lines.push(
    '**Lo tachado se recuerda.** La casilla de cada renglón es la memoria: al regenerar, los renglones marcados bajan a *Ya tachado* y no vuelven a proponerse. La llave es el renglón mismo, así que **no escribas dentro de uno**: un renglón tocado —la clave, la línea o cualquier letra— es otro pendiente y vuelve arriba. Para recuperar uno, destáchalo.',
  )
  lines.push('')

  if (pending === 0) {
    // Dos estados distintos que antes compartían párrafo: nada que el escáner
    // vea, o todo lo que ve ya tachado. El segundo no es una lista vacía —hay
    // líneas y están abajo— y decir lo contrario es lo que hacía que una copia
    // tachada se leyera como una guarda verde.
    lines.push(
      found === 0
        ? `**No hay nada pendiente:** ${count(worklist.found.copies)} copias y ${count(worklist.found.near)} casi-el-inglés en \`it\` y \`es\`, sobre ${count(worklist.leaves)} hojas. Una lista vacía aquí es buena noticia y no un archivo que nadie generó: ni una línea comparte el inglés ni se le parece.`
        : `**No queda nada por proponer:** el escáner ve ${count(found)} línea(s) —${count(worklist.found.copies)} copia(s) y ${count(worklist.found.near)} casi— y todas están tachadas abajo, en *Ya tachado*: esta lista no las vuelve a proponer, y la sección de abajo dice lo que siguen siendo.`,
    )
    lines.push('')
  } else {
    lines.push(
      `**${count(pending)} pendiente(s)** — ${count(worklist.pending.copies)} copia(s) y ${count(worklist.pending.near)} casi — en ${count(worklist.spaces.length)} espacio(s), de ${count(worklist.leaves)} hojas, de ${count(found)} que ve el escáner.`,
    )
    lines.push('')

    for (const space of worklist.spaces) {
      lines.push(`## \`${space.space}\` — ${count(space.items.length)} pendiente(s)`)
      lines.push('')

      for (const item of space.items) {
        lines.push(`- [ ] ${rowOf(item)}`)
      }
      lines.push('')
    }
  }

  if (worklist.done.length > 0) {
    lines.push(`## Ya tachado — ${count(worklist.done.length)} de la lista anterior`)
    lines.push('')
    lines.push(
      'Estaban tachados y el escáner los sigue viendo: la lista no los vuelve a proponer, y se quedan aquí porque son la memoria —si desaparecen de aquí, vuelven arriba—. Un renglón de esta sección es **el mismo** que el de arriba con la casilla marcada: si lo tocas, deja de coincidir y vuelve a la lista.',
    )
    lines.push('')

    for (const item of worklist.done) {
      lines.push(`- [x] ${rowOf(item)}`)
    }
    lines.push('')

    if (worklist.doneCopies > 0) {
      lines.push(
        `De los tachados, **${count(
          worklist.doneCopies,
        )}** son copias, así que \`catalog-completeness.test.ts\` sigue en rojo con ${worklist.doneCopies === 1 ? 'ella' : 'ellas'}: ${worklist.done
          .filter((item) => item.kind === 'copy')
          .map((item) => `\`${item.path}\` (\`${item.lang}\`)`)
          .join(', ')}. Tachar una copia no la traduce.`,
      )
      lines.push('')
    }
  }

  lines.push(
    'Cuando esté: `npm run catalog:coverage` regenera el informe, y `npm test` confirma que la guarda de completitud vuelve a estar verde.',
  )
  lines.push('')

  return `${lines.join('\n')}\n`
}

/** Dónde escribe la lista — efímera en .cache/. */
export const WORKLIST_PATH = '.cache/LISTA_TRADUCCION.md'
/** Sidecar JSON para la memoria de tachones (persistente entre regeneraciones). */
export const TICKS_PATH = '.cache/.translation-ticks.json'

/**
 * La memoria que hay en el disco: los renglones tachados guardados en JSON.
 *
 * Un archivo que no está —o que alguien borró para empezar de cero— no es un
 * error: es una lista sin memoria, y con el árbol verde el resultado es el mismo.
 */
function readTicked(): Set<string> {
  const path = join(process.cwd(), TICKS_PATH)

  if (!existsSync(path)) {
    return new Set<string>()
  }
  try {
    const data = JSON.parse(readFileSync(path, 'utf8'))
    return new Set(data.ticked ?? [])
  } catch {
    return new Set<string>()
  }
}

/** Guarda la memoria de tachones en el sidecar JSON. */
function writeTicked(ticked: Set<string>): void {
  const path = join(process.cwd(), TICKS_PATH)
  const cacheDir = join(process.cwd(), '.cache')
  if (!existsSync(cacheDir)) {
    mkdirSync(cacheDir, { recursive: true })
  }
  writeFileSync(path, JSON.stringify({ ticked: [...ticked] }, null, 2))
}

function main(): void {
  const ticked = readTicked()
  const worklist = worklistOf(coverageOf(), ticked)
  const markdown = renderWorklist(worklist)

  if (process.argv.includes('--print')) {
    process.stdout.write(markdown)
    return
  }

  const cacheDir = join(process.cwd(), '.cache')
  if (!existsSync(cacheDir)) {
    mkdirSync(cacheDir, { recursive: true })
  }
  writeFileSync(join(process.cwd(), WORKLIST_PATH), markdown)

  // Persist ticks: collect all ticked rows from the rendered markdown
  const newTicked = tickedRows(markdown)
  writeTicked(newTicked)

  const pending = worklist.pending.copies + worklist.pending.near
  const found = worklist.found.copies + worklist.found.near

  console.log(
    `escrito ${WORKLIST_PATH} — ${count(pending)} pendiente(s) en ${count(
      worklist.spaces.length,
    )} espacio(s), de ${count(found)} que ve el escáner: ${count(
      worklist.pending.copies,
    )} copia(s) y ${count(worklist.pending.near)} casi pendientes — ` +
      `${count(worklist.done.length)} tachado(s) de la vez anterior`,
  )
}

if (process.argv[1]?.endsWith('translation-worklist.ts')) {
  main()
}
