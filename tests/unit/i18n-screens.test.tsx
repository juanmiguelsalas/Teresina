/**
 * Squero / Osteria / Naval Lab localization guard.
 *
 * The audit found these three screens speaking Italian whatever the active
 * language: their words were literals inside the components (SqueroDiagnostics,
 * SqueroBlueprint, OsteriaModal) or a hardcoded spec list (NavalLabScreen), even
 * though the catalogs already carried part of the squero copy. They now read the
 * catalog, so rendering them in English must show English and no Italian.
 *
 * Two guards: the render one below checks what a player sees, and the source one
 * at the end reads the components themselves, so a fresh Italian literal fails
 * the suite even in a branch no render test happens to reach.
 */
import type { ReactElement } from 'react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { useGameStore } from '../../src/app/store.js'
import { getCatalog } from '../../src/i18n/index.js'
import { Language } from '../../src/i18n/types.js'
import type { SailDesign } from '../../src/core/types.js'
import { OsteriaModal } from '../../src/ui/components/OsteriaModal.js'
import { NavalLabScreen } from '../../src/ui/screens/NavalLabScreen.js'
import { SailEditorScreen } from '../../src/ui/screens/SailEditorScreen.js'
import {
  HERALDIC_EMBLEMS,
  HERALDIC_PALETTE,
  HERALDIC_PATTERNS,
  HISTORICAL_PRESETS,
} from '../../src/ui/screens/squero/heraldic.js'
import { SqueroBlueprint } from '../../src/ui/screens/squero/SqueroBlueprint.js'
import { SqueroDiagnostics } from '../../src/ui/screens/squero/SqueroDiagnostics.js'
import { requiredCatalogString } from '../helpers/catalog.js'

const BLUEPRINT_PROPS = {
  activePin: 2,
  onSelectPin: () => {},
  hullCond: 90,
  sailCond: 90,
  riggingCond: 90,
  gearCond: 90,
}

const DIAGNOSTICS_PROPS = {
  activePin: null,
  hullCond: 90,
  sailCond: 90,
  riggingCond: 90,
  gearCond: 90,
  onRepair: () => {},
  onOpenSailEditor: () => {},
}

/** Italian-only markers; none may survive an English render. */
const ITALIAN_MARKERS = [
  'Perizia di Bottega',
  'Valore:',
  'Barometro di Cantiere',
  'Scala 1:25',
  'Scafo in Rovere',
  'Manovre, Timone',
  'Offri Vino',
  'Tavolo di Briscola',
  'Voci di Banchina',
  "Esci dall'Osteria",
  'Propulsione',
  'Velocità',
]

describe('Squero, Osteria and Naval Lab follow the active language', () => {
  beforeEach(() => {
    useGameStore.getState().initGame('i18n-screens', 'e2')
    useGameStore.getState().setLanguage(Language.EN)
  })

  const textOf = (node: ReactElement): string => render(node).container.textContent ?? ''

  it('renders the squero diagnostics and blueprint in English', () => {
    const text =
      textOf(<SqueroDiagnostics {...DIAGNOSTICS_PROPS} />) +
      textOf(<SqueroBlueprint {...BLUEPRINT_PROPS} />)

    expect(text).toContain('Workshop Diagnostics & Services')
    expect(text).toContain('Oak Hull & Planking')
    expect(text).toContain('Yard Barometer')
    expect(text).toContain('Point 2')
    expect(text).toContain('Value:')
    // Coins, never lire or the Italian "M." abbreviation.
    expect(text).toContain('coins')
    expect(text).not.toMatch(/\d+\s*L\./)
    expect(text).not.toMatch(/\d+\s*M\./)

    for (const marker of ITALIAN_MARKERS) {
      expect(text, marker).not.toContain(marker)
    }
  })

  it('renders the Osteria in English', () => {
    const text = textOf(<OsteriaModal onClose={() => {}} />)

    expect(text).toContain('Quayside Talk')
    expect(text).toContain('Briscola Table')
    expect(text).toContain('Offer Wine')
    expect(text).toContain('Leave the Osteria')
    expect(text).not.toMatch(/\d+\s*L\./)

    for (const marker of ITALIAN_MARKERS) {
      expect(text, marker).not.toContain(marker)
    }
  })

  it('renders the blueprint chip and the sail studio in English', () => {
    // A livery whose three names are distinctive in every language.
    useGameStore.getState().updateSailDesign({
      baseColor: 'salt_white',
      pattern: 'bands_2',
      patternColor: 'pitch_black',
      symbol: 'anchor',
      symbolColor: 'pitch_black',
      symbolPosition: 'center',
    })

    const blueprint = textOf(<SqueroBlueprint {...BLUEPRINT_PROPS} />)
    expect(blueprint).toContain('Lime White')
    expect(blueprint).toContain('Pitch Black')
    expect(blueprint).toContain('Cross and Anchor')

    const view = render(<SailEditorScreen />)
    // Visible copy: patterns, emblems and lineage names.
    expect(view.container.textContent).toContain('Double Band')
    expect(view.container.textContent).toContain('Scarpa Sun Wheel')
    expect(view.container.textContent).toContain('Scarpa Lineage')
    // Pigments are swatches, so their names reach the DOM as labels.
    expect(view.getAllByLabelText('Natural Ochre').length).toBeGreaterThan(0)

    // The module's old Italian is gone from both screens.
    for (const italian of ['Ocra Naturale', 'Nero Pece', 'Bianco Calce', 'Croce e Ancora']) {
      expect(blueprint, italian).not.toContain(italian)
      expect(view.container.textContent, italian).not.toContain(italian)
    }
  })

  it('renders the naval lab bench in English', () => {
    const text = textOf(<NavalLabScreen />)

    expect(text).toContain('What this era changes')
    expect(text).toContain('Blocks a unit, out / home')
    expect(text).toContain('Cards a haul')
    expect(text).toContain('Storm damage')
    expect(text).toContain('Fleet signal')
    // The lab reports the sea table's units, never the knots the screen used to
    // invent for it.
    expect(text).not.toMatch(/knots?|nodi|nudos/i)

    for (const marker of ITALIAN_MARKERS) {
      expect(text, marker).not.toContain(marker)
    }
  })
})

/**
 * The heraldic ids the studio and the blueprint chip name, so the catalog
 * guard below walks exactly what the screens draw.
 */
const HERALDIC_IDS = {
  palette: HERALDIC_PALETTE.map((c) => c.id),
  emblems: HERALDIC_EMBLEMS.map((e) => e.id as string),
  patterns: HERALDIC_PATTERNS.map((p) => p.id as string),
  presets: HISTORICAL_PRESETS.map((p) => p.id),
}

const LANGUAGES = [Language.EN, Language.IT, Language.ES] as const

describe('the heraldic words live in the catalog, not in the module', () => {
  it('names every pigment, charge, pattern and lineage in all three languages', () => {
    for (const lang of LANGUAGES) {
      const se = getCatalog(lang).sailEditor

      for (const id of HERALDIC_IDS.palette) {
        expect(se.palette[id]?.name.trim().length, `palette.${id} in ${lang}`).toBeGreaterThan(0)
        expect(se.palette[id]?.desc.trim().length, `palette.${id} desc in ${lang}`).toBeGreaterThan(
          0,
        )
      }

      for (const id of HERALDIC_IDS.emblems) {
        expect(se.emblems[id]?.name.trim().length, `emblems.${id} in ${lang}`).toBeGreaterThan(0)
        expect(
          se.emblems[id]?.origin.trim().length,
          `emblems.${id} origin in ${lang}`,
        ).toBeGreaterThan(0)
      }

      for (const id of HERALDIC_IDS.patterns) {
        expect(se.patterns[id]?.name.trim().length, `patterns.${id} in ${lang}`).toBeGreaterThan(0)
        expect(
          se.patterns[id]?.desc.trim().length,
          `patterns.${id} desc in ${lang}`,
        ).toBeGreaterThan(0)
      }

      for (const id of HERALDIC_IDS.presets) {
        expect(se.presets[id]?.name.trim().length, `presets.${id} in ${lang}`).toBeGreaterThan(0)
        expect(
          se.presets[id]?.family.trim().length,
          `presets.${id} family in ${lang}`,
        ).toBeGreaterThan(0)
        expect(se.presets[id]?.desc.trim().length, `presets.${id} desc in ${lang}`).toBeGreaterThan(
          0,
        )
      }
    }
  })

  it('reads the same pigment, charge and pattern differently per language', () => {
    // Only the names, and only where the catalogue really translates them: a
    // lineage called "Madonna della Navicella" is a proper name and reads the
    // same in every language on purpose.
    const nameOf = (lang: Language, path: 'palette' | 'emblems' | 'patterns', id: string) =>
      getCatalog(lang).sailEditor[path][id]?.name ?? ''

    for (const [path, ids] of [
      ['palette', HERALDIC_IDS.palette],
      ['emblems', HERALDIC_IDS.emblems],
      ['patterns', HERALDIC_IDS.patterns],
    ] as const) {
      for (const id of ids) {
        const variants = LANGUAGES.map((lang) => nameOf(lang, path, id))

        expect(new Set(variants).size, `${path}.${id}: ${variants.join(' | ')}`).toBe(
          LANGUAGES.length,
        )
      }
    }
  })
})

/**
 * The Sail Studio and the Squero Blueprint, drawn in Italian and Spanish.
 *
 * The English renders above prove the two screens dropped their Italian
 * literals; this one proves they actually speak the other two languages. Every
 * expectation is read from the catalog of the language under test, so a screen
 * that keeps serving another language's copy fails twice: the line the active
 * language expects is missing, and the foreign one is still on screen.
 */

/** A livery whose pigment and charge names are distinctive in every language. */
const ANCHOR_LIVERY: SailDesign = {
  baseColor: 'salt_white',
  pattern: 'bands_2',
  patternColor: 'pitch_black',
  symbol: 'anchor',
  symbolColor: 'pitch_black',
  symbolPosition: 'center',
}

/**
 * Everything the studio writes, keyed the way the catalog keys it. The
 * pigments, charges, patterns and lineages come from the heraldic module's ids,
 * exactly as the screen looks them up.
 */
const STUDIO_PATHS = [
  'sailEditor.kicker',
  'sailEditor.title',
  'sailEditor.viewSail',
  'sailEditor.viewForesail',
  'sailEditor.viewBoat',
  'sailEditor.familyLabel',
  'sailEditor.rootLabel',
  'sailEditor.mineralNote',
  'sailEditor.step1Title',
  'sailEditor.step2Title',
  'sailEditor.step3Title',
  'sailEditor.step4Title',
  'sailEditor.patternColorKicker',
  'sailEditor.symbolColorKicker',
  'sailEditor.presetsTitle',
  'sailEditor.positionTitle',
  'sailEditor.posUpper',
  'sailEditor.posCenter',
  'sailEditor.posLower',
  'sailEditor.recognitionTitle',
  'sailEditor.recognitionMultiplier',
  'sailEditor.recognitionDecay',
  'sailEditor.recognitionDecayValue',
  'sailEditor.workshopCost',
  'sailEditor.applyBtn',
  'sailEditor.svgAriaLabel',
  ...HERALDIC_PALETTE.flatMap((c) => [
    `sailEditor.palette.${c.id}.name`,
    `sailEditor.palette.${c.id}.desc`,
  ]),
  ...HERALDIC_EMBLEMS.map((e) => `sailEditor.emblems.${e.id as string}.name`),
  ...HERALDIC_PATTERNS.map((p) => `sailEditor.patterns.${p.id as string}.name`),
  ...HISTORICAL_PRESETS.flatMap((p) => [
    `sailEditor.presets.${p.id}.name`,
    `sailEditor.presets.${p.id}.family`,
  ]),
]

/** Everything the blueprint writes. `BLUEPRINT_PROPS` pins point 2's card open. */
const BLUEPRINT_PATHS = [
  ...['pin1Title', 'pin2Title', 'pin3Title', 'pin4Title'].map((key) => `squero.blueprint.${key}`),
  ...['pin1Label', 'pin2Label', 'pin3Label', 'pin4Label'].map((key) => `squero.blueprint.${key}`),
  // Only the selected point draws its appraisal card.
  ...['Name', 'Material', 'Spec', 'Note'].map((key) => `squero.blueprint.pin2${key}`),
  'squero.blueprint.appraisalKicker',
  'squero.blueprint.materialsHeading',
  'squero.blueprint.specsHeading',
  'squero.blueprint.scaleLabel',
  'squero.blueprint.yardBarometer',
  'squero.blueprint.authenticityLabel',
  'squero.blueprint.riskLabel',
  // A freshly built Teresina scores full authenticity, hence the mild verdict.
  'squero.blueprint.riskMinimal',
  'squero.blueprint.valueLabel',
  'squero.blueprint.yardLocation',
  'squero.blueprint.plateAria',
  'squero.blueprint.plateTitleLine',
  'squero.blueprint.plateVesselLine',
  'squero.blueprint.plateLengthLine',
  'squero.blueprint.plateDraftLine',
  'squero.blueprint.plateNorth',
  'squero.blueprint.plateBase',
]

/**
 * What a screen put on the page: its text nodes plus the `aria-label`, `title`
 * and `alt` attributes, where the swatches, the pigment tooltips and the
 * blueprint hotspots keep their copy.
 *
 * The words are kept twice: `text` glues them together, which is how a test
 * asks "is this line on screen", and `pieces` leaves each node and attribute on
 * its own, which is how the leak check avoids reading two neighbours as one
 * foreign word. The tree is unmounted straight away so a later store update
 * cannot rewrite what was just captured.
 */
interface Drawn {
  text: string
  pieces: string[]
}

function drawnText(node: ReactElement): Drawn {
  const { container, unmount } = render(node)
  const pieces: string[] = []

  const collect = (element: Element): void => {
    for (const child of Array.from(element.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) {
        pieces.push(child.textContent ?? '')
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        collect(child as Element)
      }
    }

    for (const name of ['aria-label', 'title', 'alt']) {
      const attribute = element.getAttribute(name)

      if (attribute !== null) {
        pieces.push(attribute)
      }
    }
  }

  collect(container)

  const words = pieces.filter((piece) => piece.trim().length > 0)

  unmount()

  return { text: words.join(' '), pieces: words }
}

/**
 * `drawn` carries every `path` in `lang`, and no other language's copy of it.
 */
function expectSpeaksLanguage(
  label: string,
  lang: Language,
  drawn: Drawn,
  paths: readonly string[],
): void {
  for (const path of paths) {
    const mine = requiredCatalogString(lang, path)

    expect(drawn.text, `${label} in ${lang} is missing ${path}`).toContain(mine)

    for (const other of LANGUAGES) {
      if (other === lang) {
        continue
      }

      const theirs = requiredCatalogString(other, path)

      // A proper name or a cognate reads the same everywhere: not a leak. Nor
      // is a foreign line that is merely the tail of ours — Italian "Bordura
      // Perimetrale" ends in the Spanish "Bordura Perimetral" — so finding it
      // there is not evidence of anything.
      if (theirs === mine || mine.includes(theirs)) {
        continue
      }

      const leaked = drawn.pieces.filter((piece) => piece.includes(theirs))

      expect(leaked, `${label} in ${lang} still carries the ${other} copy of ${path}`).toEqual([])
    }
  }
}

describe('the Sail Studio and the Squero Blueprint speak Italian and Spanish', () => {
  beforeEach(() => {
    useGameStore.getState().initGame('studio-it-es', 'e2')
  })

  it.each([Language.IT, Language.ES])('draws both screens in %s', (lang) => {
    useGameStore.getState().setLanguage(lang)

    // The livery the game opens with is signed with the owner's initials, so
    // this first pass also reads the monogram field and the initials lineage.
    const initialsStudio = drawnText(<SailEditorScreen />)

    expectSpeaksLanguage('sail studio (initial livery)', lang, initialsStudio, [
      ...STUDIO_PATHS,
      'sailEditor.initialsLabel',
      'sailEditor.emblems.initials.origin',
    ])

    useGameStore.getState().updateSailDesign(ANCHOR_LIVERY)

    const studio = drawnText(<SailEditorScreen />)

    expectSpeaksLanguage('sail studio (anchor livery)', lang, studio, [
      ...STUDIO_PATHS,
      'sailEditor.emblems.anchor.origin',
      // Repainting the livery already on the boat is free, so this pass is the
      // one that reads the waiver line instead of the fee.
      'sailEditor.freePainting',
    ])

    const blueprint = drawnText(<SqueroBlueprint {...BLUEPRINT_PROPS} />)

    expectSpeaksLanguage('squero blueprint', lang, blueprint, BLUEPRINT_PATHS)

    // Two lines are templates in the catalog, so they are composed here the way
    // the screens compose them: the livery chip, which names the design by the
    // heraldic ids the module turns it into, and the point caption.
    const pigment = (id: string): string =>
      requiredCatalogString(lang, `sailEditor.palette.${id}.name`)
    const chip = requiredCatalogString(lang, 'squero.blueprint.sailSummary')
      .replace('%{base}', pigment('lime'))
      .replace('%{stripe}', pigment('pitch'))
      .replace('%{symbol}', requiredCatalogString(lang, 'sailEditor.emblems.anchor.name'))
    const point = requiredCatalogString(lang, 'squero.blueprint.pointLabel').replace('%{n}', '2')

    expect(blueprint.text).toContain(chip)
    expect(blueprint.text).toContain(point)

    // The recognition badge trails the score with its own abbreviation.
    const score = String(useGameStore.getState().game.recognition)
    const points = `${score} ${requiredCatalogString(lang, 'sailEditor.pointsUnit')}`

    expect(studio.text).toContain(points)
  })
})

/** Every file that renders squero / osteria / naval lab copy to the player. */
const LOCALIZED_SOURCES = [
  'src/ui/screens/squero/SqueroDiagnostics.tsx',
  'src/ui/screens/squero/SqueroBlueprint.tsx',
  'src/ui/screens/squero/TeresinaBoatSvg.tsx',
  'src/ui/screens/squero/SqueroWorkshopLog.tsx',
  'src/ui/screens/squero/heraldic.tsx',
  'src/ui/screens/SailEditorScreen.tsx',
  'src/ui/components/OsteriaModal.tsx',
  'src/ui/screens/NavalLabScreen.tsx',
]

/** Distinctive Italian words; a false hit would be a bug in this list too. */
const ITALIAN_LITERALS = [
  'Scafo',
  'Vele',
  'Timone',
  'Attrezzi',
  'Bottega',
  'Cantiere',
  'Perizia',
  'Voci di',
  'Tavolo di',
  'Offri',
  'Esci dall',
  'Gioca un',
  'Propulsione',
  'Velocità',
  'Stiva',
  'Equipaggio',
  'Carburante',
  'Autonomia',
  'Manovre',
  'Usura',
  'Tensione',
  'Compromessa',
  'Bicchieri',
  'Marinai',
  'Cassa',
  'Valore',
  'Rischio',
  'Materiali',
  'Dimensioni',
  'PIANO COSTRUTTIVO',
  'LUNGHEZZA',
  'PESCAGGIO',
  'FONDO',
  'BRAGOZZO',
  'Tramontana',
  'Profilo',
  'monete',
  'staz',
  // Heraldry: the studio and the blueprint chip used to name pigments and
  // charges from `heraldic.tsx` in Italian.
  'Ocra',
  'Ruota Solare',
  'Fascia',
  'Inquartato',
  'Monogramma',
  'Livrea',
]

/** Comments are code, not copy: strip them so only live literals are scanned. */
const stripComments = (source: string): string =>
  source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '')

const readSource = (path: string): string =>
  stripComments(readFileSync(join(process.cwd(), path), 'utf8'))

describe('no Italian literal survives in the localized JSX', () => {
  it('the scanner detects Italian in code and ignores it in comments', () => {
    const legacy = ['const chip = `Vele al Terzo: ${label}`', '{/* Punto 1: Scafo */}'].join('\n')
    const found = ITALIAN_LITERALS.filter((token) => stripComments(legacy).includes(token))

    expect(found).toContain('Vele')
    expect(found).not.toContain('Scafo')
  })

  it.each(LOCALIZED_SOURCES)('%s carries no Italian literal', (path) => {
    const found = ITALIAN_LITERALS.filter((token) => readSource(path).includes(token))

    expect(found, `${path} still holds Italian copy`).toEqual([])
  })
})
