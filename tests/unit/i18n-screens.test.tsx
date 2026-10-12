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
import { Language } from '../../src/i18n/types.js'
import { OsteriaModal } from '../../src/ui/components/OsteriaModal.js'
import { NavalLabScreen } from '../../src/ui/screens/NavalLabScreen.js'
import { SqueroBlueprint } from '../../src/ui/screens/squero/SqueroBlueprint.js'
import { SqueroDiagnostics } from '../../src/ui/screens/squero/SqueroDiagnostics.js'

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

  it('renders the naval lab specs in English', () => {
    const text = textOf(<NavalLabScreen />)

    expect(text).toContain('Propulsion')
    expect(text).toContain('Speed')
    expect(text).toContain('Range')

    for (const marker of ITALIAN_MARKERS) {
      expect(text, marker).not.toContain(marker)
    }
  })
})

/** Every file that renders squero / osteria / naval lab copy to the player. */
const LOCALIZED_SOURCES = [
  'src/ui/screens/squero/SqueroDiagnostics.tsx',
  'src/ui/screens/squero/SqueroBlueprint.tsx',
  'src/ui/screens/squero/TeresinaBoatSvg.tsx',
  'src/ui/screens/squero/SqueroWorkshopLog.tsx',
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
