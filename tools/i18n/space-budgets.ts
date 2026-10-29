/**
 * How large each catalog space may grow before someone has to say why.
 *
 * `computed-reads.ts` caps the leaves a *computed lookup* carries alone, because
 * a leaf added inside a covered subtree is read the day it is born. That left the
 * other half of the same risk unwatched: a space can grow a leaf at a time —
 * three strings each, in three languages — with every guard green, because a leaf
 * a component names one by one breaks the build loudly when it is *renamed* and
 * says nothing at all about being *added*. This file is the same mechanism at the
 * grain of the space, and it is the only place a space's size is written down.
 *
 * What is capped here is the space's own leaves — the first number of the
 * report's table — because the cost being watched is maintenance and translation,
 * and a leaf is three strings whether a screen names it or a lookup carries it.
 * The root budgets stay separate numbers because they answer a different
 * question: what a single line holds *alone*. The report prints the two in two
 * tables, and a content namespace like `knowledge` can appear in both with the
 * same number for two different reasons.
 *
 * Only the first-level spaces carry a budget. A second number for a sub-space
 * would be a second agreement about leaves a top-level budget already counts, so
 * the sub-space table stays a lens on where a namespace keeps its bulk and not
 * another cap.
 *
 * `DEFAULT_SPACE_BUDGET` is the same 24 as the roots' default, and for the same
 * reason: 24 leaves is a screen's own copy, the size a namespace reaches as a
 * by-product of the interface indexing its own lists. The fifteen spaces below
 * hold more because the game asked them for more — a book, a yard, an editor, a
 * content table — and each one says what it is holding. `spaceBudgetFor` is the
 * only reader, and `tests/unit/catalog-coverage.test.ts` requires every entry to
 * be a real space, to be above the default and to carry its reason: an exception
 * that no longer is one has to be pruned.
 */
export const DEFAULT_SPACE_BUDGET = 24

/** One declared space budget: the space, what it may hold, and why that is fine. */
export interface SpaceBudget {
  readonly space: string
  /** The most leaves the space may hold, in the three languages at once. */
  readonly budget: number
  /** The content that justifies it, so the number can be checked. */
  readonly reason: string
}

/**
 * The spaces allowed to hold more than the default, and why.
 *
 * Each line names what the space carries today, so the next leaf of any of them
 * is a deliberate edit to this file rather than a silent one. Order is the
 * report's: largest first.
 */
export const SPACE_BUDGETS: readonly SpaceBudget[] = [
  {
    space: 'logbook',
    budget: 183,
    reason:
      'el cuaderno entero: las pestañas de jornada, barco, crónica, familia, cuentas y reputación, más las 48 plantillas de §9.7',
  },
  {
    space: 'squero',
    budget: 141,
    reason:
      'el astillero: el plano (45 rótulos), el diagnóstico (45), el diario de taller y los resultados de la obra',
  },
  {
    space: 'sailEditor',
    budget: 87,
    reason:
      'el editor de velas: cuatro listas por identificador —emblemas (20), patrones (14), presets (12) y paleta (10)— más sus rótulos',
  },
  {
    space: 'knowledge',
    budget: 72,
    reason: '§9.3: 24 cartas × nombre, descripción y efecto, leídas por `knowledge[cardId]`',
  },
  {
    space: 'sea',
    budget: 74,
    reason:
      'la tabla del mar: 26 eventos, selección de capturas y los resúmenes por profundidad, rumbo y trimado',
  },
  {
    space: 'harbor',
    budget: 55,
    reason:
      'el puerto: 15 hitos con sus opciones de hogar, más la hidrografía del canal (marea, tendencia y barra)',
  },
  {
    space: 'navalLab',
    budget: 52,
    reason: 'el laboratorio naval: las lecturas de cada era, viento y carta de tiempo',
  },
  {
    space: 'prep',
    budget: 48,
    reason:
      'la preparación de la salida: las 21 hojas de las zonas de pesca, el registro de tripulación y la leyenda del escenario',
  },
  {
    space: 'passengers',
    budget: 40,
    reason: '§5.17: las diez fichas del muelle de fletamento × título, prompt y las dos decisiones',
  },
  {
    space: 'land',
    budget: 39,
    reason:
      'el borgo: descanso, banchina, familia, squero, repintado, velas de otros, trattoria, contratos de hotel y la leyenda del escenario',
  },
  {
    space: 'market',
    budget: 34,
    reason:
      'la lonja: los compradores con sus especificaciones por puerto, el lado de la pizarra y la leyenda del escenario',
  },
  {
    space: 'osteria',
    budget: 32,
    reason: 'la taberna: las nueve habladurías y las etiquetas de la briscola',
  },
  {
    space: 'common',
    budget: 31,
    reason:
      'las palabras que no son de ninguna pantalla: fases, estaciones y unidades, compartidas',
  },
  {
    space: 'settlement',
    budget: 27,
    reason: 'la liquidación: los interludios por estación y las etiquetas del balance',
  },
  {
    space: 'nav',
    budget: 26,
    reason: 'el marco de navegación: pestañas, eras y moral, presentes en todas las pantallas',
  },
  {
    space: 'charter',
    budget: 25,
    reason: 'el muelle de fletamento: sus propios rótulos de §5.17, aparte del mazo de pasajeros',
  },
]

/** What a first-level catalog space may hold. The only reader of `SPACE_BUDGETS`. */
export function spaceBudgetFor(space: string): number {
  return SPACE_BUDGETS.find((entry) => entry.space === space)?.budget ?? DEFAULT_SPACE_BUDGET
}
