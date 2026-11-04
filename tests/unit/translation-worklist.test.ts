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
  TICKS_PATH,
  renderWorklist,
  tickedRows,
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
    expect(worklistOf(withPending()).pending.copies).toBe(1)
    expect(worklistOf(withPending()).pending.near).toBe(2)
    // Y lo que el escáner ve, tachado o no, que es de lo que habla el párrafo
    // del principio.
    expect(worklistOf(withPending()).found).toEqual({ copies: 1, near: 2 })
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

  it('recuerda lo tachado entre regeneraciones, y nada más que eso', () => {
    const copy = 'logbook.boat.heirlooms.penelo.name'
    const reviewed = 'sailEditor.emblems.heart.origin'
    const before = renderWorklist(worklistOf(withPending()))
    const tick = (markdown: string, path: string): string =>
      markdown.replace(`- [ ] \`${path}\``, `- [x] \`${path}\``)
    const after = renderWorklist(worklistOf(withPending(), tickedRows(tick(before, reviewed))))
    const worklist = worklistOf(withPending(), tickedRows(after))

    // El tachado baja al final y no vuelve a proponerse: sigue en el documento
    // —es la memoria— pero fuera de los espacios donde se trabaja.
    expect(after).toContain(`## Ya tachado — 1 de la lista anterior`)
    expect(after).not.toContain(`- [ ] \`${reviewed}\``)
    expect(worklist.done.map((item) => item.path)).toEqual([reviewed])
    expect(worklist.spaces.flatMap((space) => space.items.map((item) => item.path))).not.toContain(
      reviewed,
    )
    expect(worklist.pending.copies).toBe(1)
    expect(worklist.pending.near).toBe(1)
    expect(worklist.found).toEqual({ copies: 1, near: 2 })

    // Y el renglón del final es el de arriba con la casilla marcada, ni una letra
    // distinta: sobre eso se reconoce al regenerar la vez siguiente.
    const row =
      '- [ ] `sailEditor.emblems.heart.origin` — **casi** en `es` (100 % del vocabulario, 100 % de la longitud) · en “Madonna della Navicella.” · es “Madonna della Navicella”'

    expect(before).toContain(row)
    expect(after).toContain(row.replace('- [ ] ', '- [x] '))

    // Regenerar dos veces no mueve nada: la memoria se lee de lo que ella misma
    // escribió.
    expect(renderWorklist(worklistOf(withPending(), tickedRows(after)))).toBe(after)

    // Destachar es la forma de pedir que vuelva, y un renglón tocado es otro
    // pendiente: la memoria compara el renglón entero.
    expect(renderWorklist(worklistOf(withPending(), tickedRows(before)))).toBe(before)
    const touched = after.replace('es “Madonna della Navicella”', 'es “Madonna della Navicella!!”')
    const touchedWorklist = worklistOf(withPending(), tickedRows(touched))

    expect(touchedWorklist.done).toEqual([])
    expect(touchedWorklist.pending.near).toBe(2)

    // Un tachado que el escáner ya no ve —traducido o declarado— no se recuerda:
    // no hay nada que recordar de lo que no está, y no deja una sección vacía.
    const fixed: WorklistSource = {
      ...withPending(),
      language: { ...withPending().language, copies: [] },
    }
    const fixedMarkdown = renderWorklist(worklistOf(fixed, tickedRows(tick(before, copy))))

    expect(worklistOf(fixed, tickedRows(tick(before, copy))).done).toEqual([])
    expect(fixedMarkdown).not.toContain('## Ya tachado')
  })

  it('no deja que una copia tachada parezca resuelta', () => {
    // Tachar una copia es lo que más fácil es hacer sin querer, y es lo que menos
    // puede silenciarse: la guarda sigue en rojo con ella, así que la sección lo
    // dice con el nombre y el idioma delante.
    const copy = 'logbook.boat.heirlooms.penelo.name'
    const before = renderWorklist(worklistOf(withPending()))
    const after = renderWorklist(
      worklistOf(
        withPending(),
        tickedRows(before.replace(`- [ ] \`${copy}\``, `- [x] \`${copy}\``)),
      ),
    )
    const worklist = worklistOf(withPending(), tickedRows(after))

    expect(worklist.doneCopies).toBe(1)
    expect(after).toContain(
      `De los tachados, **1** son copias, así que \`catalog-completeness.test.ts\` sigue en rojo con ella: \`${copy}\` (\`it\`). Tachar una copia no la traduce.`,
    )
    // Sigue contada como lo que es: fuera de los pendientes, pero dicha.
    expect(worklist.pending.copies).toBe(0)
    expect(worklist.pending.near).toBe(2)
    expect(worklist.found.copies).toBe(1)
  })

  it('dice la verdad cuando todo lo que el escáner ve está tachado', () => {
    // El estado que rompía el párrafo: el escáner sigue viendo una copia, y está
    // tachada. El documento no puede llamarlo «nada pendiente» ni dar la guarda
    // por verde —lo estuvo haciendo—: lo que tiene que decir es que no queda nada
    // por proponer y cuánto sigue viendo.
    const before = renderWorklist(worklistOf(withPending()))
    const allTicked = before.replace(/- \[ \]/g, '- [x]')
    const worklist = worklistOf(withPending(), tickedRows(allTicked))
    const markdown = renderWorklist(worklist)

    expect(worklist.pending).toEqual({ copies: 0, near: 0 })
    expect(worklist.found).toEqual({ copies: 1, near: 2 })
    expect(markdown).toContain(
      '**No queda nada por proponer:** el escáner ve 3 línea(s) —1 copia(s) y 2 casi— y todas están tachadas abajo',
    )
    expect(markdown).not.toContain('No hay nada pendiente')
    expect(markdown).not.toContain('la guarda de completitud está verde')
    // Y el rojo sigue dicho, con el nombre de la copia, en la sección de abajo.
    expect(markdown).toContain(
      'así que `catalog-completeness.test.ts` sigue en rojo con ella: `logbook.boat.heirlooms.penelo.name` (`it`)',
    )
  })

  it('no le echa la culpa a la guarda de una línea que sólo se le parece', () => {
    // Una `casi` no es un fallo de la guarda de completitud: el escáner la mide y
    // el build ni se entera. El párrafo del principio no puede decir que algo
    // está en rojo cuando lo que hay es una línea parecida a la inglesa.
    const base = withPending()
    const nearOnly: WorklistSource = {
      ...base,
      language: { ...base.language, copies: [] },
    }
    const before = renderWorklist(worklistOf(nearOnly))
    const markdown = renderWorklist(
      worklistOf(nearOnly, tickedRows(before.replace(/- \[ \]/g, '- [x]'))),
    )

    expect(markdown).toContain(
      '**No queda nada por proponer:** el escáner ve 2 línea(s) —0 copia(s) y 2 casi—',
    )
    expect(markdown).not.toContain('sigue en rojo')
  })

  it('sólo lee como memoria los renglones tachados de verdad', () => {
    const markdown = [
      '# Lista',
      '',
      '- [ ] `nav.eras.e1` — **copia** en `es` · en “Era I: Sail” · es “Era I: Sail”',
      '- [x] `nav.eras.e2` — **copia** en `es` · en “Era II: Steam” · es “Era II: Steam”',
      '- [X] `nav.eras.e3` — **copia** en `es` · en “Era III: Motor” · es “Era III: Motor”',
      '[x] `nav.eras.e4` — sin casilla de lista, no es un renglón de la lista',
      '### Ya tachado — 1 de la lista anterior',
      'De los tachados, **1** son copias.',
    ].join('\n')

    expect([...tickedRows(markdown)].sort()).toEqual([
      '`nav.eras.e2` — **copia** en `es` · en “Era II: Steam” · es “Era II: Steam”',
      '`nav.eras.e3` — **copia** en `es` · en “Era III: Motor” · es “Era III: Motor”',
    ])
    expect(tickedRows('')).toEqual(new Set())
  })

  it('deja el archivo como documento de trabajo, fuera de git', () => {
    // Los tachones son de quien lee la lista: si el archivo se commitea, el
    // siguiente `npm run catalog:worklist` los borra del repositorio.
    const ignored = readFileSync(join(process.cwd(), '.gitignore'), 'utf8')

    expect(WORKLIST_PATH).toBe('.cache/LISTA_TRADUCCION.md')
    expect(TICKS_PATH).toBe('.cache/.translation-ticks.json')
    // Ambos están bajo .cache/ que está en .gitignore
    expect(ignored).toContain('.cache/')
  })
})
