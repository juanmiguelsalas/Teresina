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
 * tachones son de quien lo lee, así que regenerarlo los tira, y eso es lo
 * esperado —por eso está en `.gitignore` y por eso nada aquí se compara byte a
 * byte—. Lo que la guarda protege es el generador, sobre líneas construidas a
 * mano, porque con el árbol verde esta lista está vacía y un archivo vacío no
 * demuestra nada.
 */
import { writeFileSync } from 'node:fs'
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

export interface TranslationWorklist {
  /** Los espacios con algo pendiente, de más a menos trabajo. */
  spaces: WorklistSpace[]
  /** Las hojas del catálogo, para la línea de resumen. */
  leaves: number
  copies: number
  near: number
}

/** La lista, como datos. */
export function worklistOf(source: WorklistSource): TranslationWorklist {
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
  const bySpace = new Map<string, WorklistItem[]>()

  for (const item of items) {
    const space = item.path.split('.')[0] ?? item.path

    bySpace.set(space, [...(bySpace.get(space) ?? []), item])
  }

  const spaces = [...bySpace.entries()]
    .map(([space, list]) => ({
      space,
      // Lo que la guarda está fallando va primero: es lo que pone el build en
      // rojo, y dentro de cada clase el orden es la clave, para poder buscarla.
      items: list.sort(
        (a, b) =>
          Number(b.kind === 'copy') - Number(a.kind === 'copy') ||
          a.path.localeCompare(b.path) ||
          a.lang.localeCompare(b.lang),
      ),
    }))
    .sort((a, b) => b.items.length - a.items.length || a.space.localeCompare(b.space))

  return {
    spaces,
    leaves: source.totals.leaves,
    copies: language.copies.length,
    near: language.suspicious.length,
  }
}

/** El documento, en markdown, tal y como queda en el disco. */
export function renderWorklist(worklist: TranslationWorklist): string {
  const lines: string[] = []
  const pending = worklist.copies + worklist.near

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

  if (pending === 0) {
    lines.push(
      `**No hay nada pendiente:** 0 copias y 0 casi-el-inglés en \`it\` y \`es\`, sobre ${count(worklist.leaves)} hojas. Una lista vacía aquí es buena noticia y no un archivo que nadie generó: la guarda de completitud está verde, y ninguna línea comparte el inglés ni se le parece.`,
    )
    lines.push('')

    return `${lines.join('\n')}\n`
  }

  lines.push(
    `**${count(pending)} pendiente(s)** — ${count(worklist.copies)} copia(s) y ${count(worklist.near)} casi — en ${count(worklist.spaces.length)} espacio(s), de ${count(worklist.leaves)} hojas.`,
  )
  lines.push('')

  for (const space of worklist.spaces) {
    lines.push(`## \`${space.space}\` — ${count(space.items.length)} pendiente(s)`)
    lines.push('')

    for (const item of space.items) {
      const why =
        item.kind === 'copy'
          ? `**copia** en \`${item.lang}\``
          : item.by.includes('words')
            ? `**casi** en \`${item.lang}\` (${percent(item.wordOverlap ?? 0)} del vocabulario, ${percent(item.lengthRatio ?? 0)} de la longitud)`
            : `**casi** en \`${item.lang}\` (${count(item.letters ?? 0)} letra(s) cambiadas: la palabra inglesa escrita otra vez)`

      lines.push(
        `- [ ] \`${item.path}\` — ${why} · en “${item.english}” · ${item.lang} “${item.value}”`,
      )
    }
    lines.push('')
  }

  lines.push(
    'Cuando esté: `npm run catalog:coverage` regenera el informe, y `npm test` confirma que la guarda de completitud vuelve a estar verde.',
  )
  lines.push('')

  return `${lines.join('\n')}\n`
}

/** Dónde escribe la lista. Es un documento de trabajo, y está en `.gitignore`. */
export const WORKLIST_PATH = 'LISTA_TRADUCCION.md'

function main(): void {
  const worklist = worklistOf(coverageOf())
  const markdown = renderWorklist(worklist)

  if (process.argv.includes('--print')) {
    process.stdout.write(markdown)
    return
  }

  writeFileSync(join(process.cwd(), WORKLIST_PATH), markdown)
  console.log(
    `escrito ${WORKLIST_PATH} — ${count(worklist.copies + worklist.near)} pendiente(s) en ` +
      `${count(worklist.spaces.length)} espacio(s): ${count(worklist.copies)} copia(s), ${count(worklist.near)} casi`,
  )
}

if (process.argv[1]?.endsWith('translation-worklist.ts')) {
  main()
}
