/**
 * La lista de traducción no puede dejar de saber leer el catálogo.
 *
 * Con el árbol verde la lista está **vacía**: no hay copias y no hay casi-el-inglés
 * en los dos idiomas, así que generarla y comparar bytes —lo que hace el informe—
 * no demostraría nada. Lo que se prueba aquí es el generador, sobre líneas
 * construidas a mano e inyectadas en el escáner real: que nombre la clave, el
 * inglés y la línea actual, que diga de qué clase es cada pendiente, que agrupe
 * por espacio y que no se cuele lo que no es un pendiente (una hoja limpia, una
 * acordada).
 *
 * También se comprueba que el archivo siga siendo un documento de trabajo: si
 * alguien le quita el `.gitignore`, los tachones empiezan a commitearse y la lista
 * deja de poder regenerarse.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { coverageOf } from '../../tools/i18n/catalog-coverage.js'
import type { LanguageUsage } from '../../tools/i18n/language-usage.js'
import {
  WORKLIST_PATH,
  renderWorklist,
  worklistOf,
  type WorklistSource,
} from '../../tools/i18n/translation-worklist.js'

const coverage = coverageOf()

/**
 * El escáner de verdad con tres pendientes inyectados donde el árbol está limpio:
 * una copia entera en `it` y dos casi en `es`, una por cada prueba —la de las
 * palabras (`lengthRatio` y `wordOverlap` encima de su umbral) y la de las letras
 * (`letterSlip` con una letra de distancia)—, porque el renglón de la lista tiene
 * que decir cuál de las dos la marcó.
 */
function withPending(): typeof coverage {
  const language: LanguageUsage = {
    ...coverage.language,
    copies: [
      {
        path: 'logbook.boat.heirlooms.penelo.name',
        lang: 'it',
        value: 'Assunta Wind Vane (Penelo)',
      },
    ],
    suspicious: [
      {
        path: 'sailEditor.emblems.heart.origin',
        lang: 'es',
        value: 'Madonna della Navicella',
        english: 'Madonna della Navicella.',
        lengthRatio: 1,
        wordOverlap: 1,
        letterDistance: 0,
        letterSlip: false,
        by: ['words'],
        near: true,
      },
      {
        path: 'sailEditor.patterns.stripes.label',
        lang: 'it',
        value: 'Diagomal Bands',
        english: 'Diagonal Bands',
        lengthRatio: 1,
        wordOverlap: 0.33,
        letterDistance: 1,
        letterSlip: true,
        by: ['letters'],
        near: true,
      },
    ],
  }

  return { ...coverage, language }
}

describe('la lista de trabajo de la traductora', () => {
  it('nombra cada pendiente con su clave, su inglés y su línea actual', () => {
    const markdown = renderWorklist(worklistOf(withPending()))

    // Un renglón por pendiente, tachable, con las tres cosas que hacen falta para
    // trabajarlo sin abrir el catálogo.
    expect(markdown).toContain(
      '- [ ] `logbook.boat.heirlooms.penelo.name` — **copia** en `it` · en “Assunta Wind Vane (Penelo)” · it “Assunta Wind Vane (Penelo)”',
    )
    expect(markdown).toContain(
      '- [ ] `sailEditor.emblems.heart.origin` — **casi** en `es` (100 % del vocabulario, 100 % de la longitud) · en “Madonna della Navicella.” · es “Madonna della Navicella”',
    )
    // La otra prueba, dicha como lo que es: una errata sobre la palabra inglesa,
    // no un porcentaje de vocabulario que aquí no dice nada.
    expect(markdown).toContain(
      '- [ ] `sailEditor.patterns.stripes.label` — **casi** en `it` (1 letra(s) cambiadas: la palabra inglesa escrita otra vez) · en “Diagonal Bands” · it “Diagomal Bands”',
    )
    expect(markdown.match(/^- \[ \]/gm)?.length, 'one line per pending item').toBe(3)
    expect(worklistOf(withPending()).copies).toBe(1)
    expect(worklistOf(withPending()).near).toBe(2)
  })

  it('agrupa por espacio, con los que la guarda falla primero', () => {
    const markdown = renderWorklist(worklistOf(withPending()))

    expect(markdown).toContain('## `logbook` — 1 pendiente(s)')
    expect(markdown).toContain('## `sailEditor` — 2 pendiente(s)')
    expect(markdown).toContain('**3 pendiente(s)** — 1 copia(s) y 2 casi — en 2 espacio(s)')

    // Dentro de un espacio, la copia —lo que pone el build en rojo— va antes que
    // la casi, que sólo pide una mirada.
    const both: WorklistSource = {
      language: {
        ...coverage.language,
        copies: [{ path: 'logbook.z', lang: 'it', value: 'Zeta' }],
        suspicious: [
          {
            path: 'logbook.a',
            lang: 'it',
            value: 'Alpha',
            english: 'Alpha.',
            lengthRatio: 1,
            wordOverlap: 1,
            letterDistance: 0,
            letterSlip: false,
            by: ['words'],
            near: true,
          },
        ],
      },
      totals: coverage.totals,
      spaces: coverage.spaces,
    }
    const ordered = renderWorklist(worklistOf(both))

    expect(ordered.indexOf('`logbook.z`')).toBeLessThan(ordered.indexOf('`logbook.a`'))
  })

  it('no cuela lo que no es un pendiente', () => {
    const worklist = worklistOf(withPending())
    const markdown = renderWorklist(worklist)

    // Las hojas limpias y las acordadas no están: la lista sale de las dos medidas
    // del informe, no de recorrer el catálogo.
    expect(markdown).not.toContain('land.title')
    expect(markdown).not.toContain('osteria.title')
    expect(worklist.leaves).toBe(coverage.totals.leaves)
  })

  it('dice que no hay nada cuando no hay nada', () => {
    // La rama vacía sobre un escáner sin pendientes, inyectados o no: no se
    // afirma sobre el árbol de hoy a propósito, porque una línea marcada mañana
    // —con la guarda verde, que es justo lo que la medida mide— tiene que hacer
    // que la lista crezca, no que este test se ponga rojo.
    const empty: WorklistSource = {
      ...coverage,
      language: { ...coverage.language, copies: [], suspicious: [] },
    }
    const worklist = worklistOf(empty)
    const markdown = renderWorklist(worklist)

    expect(worklist.spaces).toEqual([])
    expect(markdown).toContain('No hay nada pendiente')
    expect(markdown).not.toContain('- [ ]')
    expect(markdown).not.toContain('## `')
  })

  it('deja el archivo como documento de trabajo, fuera de git', () => {
    // Los tachones son de quien lee la lista: si el archivo se commitea, el
    // siguiente `npm run catalog:worklist` los borra del repositorio.
    const ignored = readFileSync(join(process.cwd(), '.gitignore'), 'utf8')

    expect(WORKLIST_PATH).toBe('LISTA_TRADUCCION.md')
    expect(ignored, `${WORKLIST_PATH} is not gitignored`).toContain(WORKLIST_PATH)
  })
})
