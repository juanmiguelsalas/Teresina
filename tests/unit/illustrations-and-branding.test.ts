/**
 * Tests for the art direction.
 *
 * The game is drawn, not photographed: every place is now a 3D paper diorama
 * (cartapesta) on one fixed WebGL canvas behind the DOM, and there is no
 * per-screen 2D plate and no raster image anywhere. These tests hold that line
 * — they assert that the scene screens no longer mount a 2D stage, that no
 * screen falls back to a bitmap, and that the one canvas is fixed behind the
 * UI.
 */

import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AppTab, DayChoice, useGameStore } from '../../src/app/store.js'
import { TopNav } from '../../src/ui/components/TopNav.js'
import { DawnScreen } from '../../src/ui/screens/DawnScreen.js'
import { EpilogueScreen } from '../../src/ui/screens/EpilogueScreen.js'
import { HarborScreen } from '../../src/ui/screens/HarborScreen.js'
import { LandScreen } from '../../src/ui/screens/LandScreen.js'
import { MarketScreen } from '../../src/ui/screens/MarketScreen.js'
import { NightScreen } from '../../src/ui/screens/NightScreen.js'
import { PrologueScreen } from '../../src/ui/screens/PrologueScreen.js'
import { SeaTableScreen } from '../../src/ui/screens/SeaTableScreen.js'
import { SortiePrepScreen } from '../../src/ui/screens/SortiePrepScreen.js'
import { SqueroScreen, SqueroTab } from '../../src/ui/screens/SqueroScreen.js'
import { SqueroBlueprint } from '../../src/ui/screens/squero/SqueroBlueprint.js'
import { EventModal } from '../../src/ui/components/EventModal.js'
import { TitleScreen } from '../../src/ui/screens/TitleScreen.js'

const PUBLIC_ILLUSTRATIONS_DIR = join(process.cwd(), 'public', 'assets', 'illustrations')

const SCREEN_MODULES = [
  'src/ui/screens/TitleScreen.tsx',
  'src/ui/screens/DawnScreen.tsx',
  'src/ui/screens/SortiePrepScreen.tsx',
  'src/ui/screens/SeaTableScreen.tsx',
  'src/ui/screens/MarketScreen.tsx',
  'src/ui/screens/LandScreen.tsx',
  'src/ui/screens/NightScreen.tsx',
  'src/ui/screens/HarborScreen.tsx',
  'src/ui/screens/SqueroScreen.tsx',
  'src/ui/screens/PrologueScreen.tsx',
  'src/ui/screens/EpilogueScreen.tsx',
] as const

describe('The art direction', () => {
  it('keeps only the emblem in the illustration directory', () => {
    const files = readdirSync(PUBLIC_ILLUSTRATIONS_DIR)
    expect(files).toEqual(['logo_emblem.svg'])
  })

  it('has the emblem on the title screen', () => {
    useGameStore.setState({ activeTab: AppTab.Title })

    const html = renderToString(React.createElement(TopNav))

    expect(html).toContain('/assets/illustrations/logo_emblem.svg')
    expect(html).toContain('TERESINA')
  })

  it('leaves the stage to the 3D diorama on every scene screen', () => {
    useGameStore.getState().initGame('test-stage', 'e1')
    useGameStore.getState().decideDay(DayChoice.Sea)
    useGameStore.getState().prepSortie({
      zone: 'sotto_costa',
      crew: ['bepi', 'nina'],
      paired: false,
      provisions: 'standard',
      fuel: 0,
    })

    const screens: Array<[string, () => JSX.Element]> = [
      ['title', () => React.createElement(TitleScreen)],
      ['dawn', () => React.createElement(DawnScreen)],
      ['prep', () => React.createElement(SortiePrepScreen)],
      ['sea', () => React.createElement(SeaTableScreen)],
      ['market', () => React.createElement(MarketScreen)],
      ['land', () => React.createElement(LandScreen)],
      ['night', () => React.createElement(NightScreen)],
      ['harbor', () => React.createElement(HarborScreen)],
      ['squero', () => React.createElement(SqueroScreen, { initialTab: SqueroTab.Repairs })],
      ['prologue', () => React.createElement(PrologueScreen)],
      ['epilogue', () => React.createElement(EpilogueScreen)],
    ]

    for (const [name, make] of screens) {
      const html = renderToString(make())
      expect(html, `${name} should not mount a 2D stage`).not.toContain('game-stage')
      expect(html, `${name} should not show a raster plate`).not.toContain('plate-img')
    }
  })

  it('never asks the DOM for a bitmap illustration', () => {
    for (const file of SCREEN_MODULES) {
      const source = readFileSync(join(process.cwd(), file), 'utf-8')
      expect(source, `${file} should not reference a bitmap`).not.toMatch(
        /\/assets\/illustrations\/[a-z0-9_]+\.webp/,
      )
    }
  })

  it('renders technical svg elevation drawing in squero blueprint with dynamic sails', () => {
    const html = renderToString(
      React.createElement(SqueroBlueprint, {
        activePin: null,
        onSelectPin: () => {},
        hullCond: 90,
        sailCond: 90,
        riggingCond: 90,
        gearCond: 90,
      }),
    )

    expect(html).toContain('teresina-blueprint-svg')
    expect(html).not.toContain('80 40 760 460')
  })

  it('draws the blessing of the boats as vector art', () => {
    useGameStore.getState().initGame('test-event', 'e1')
    useGameStore.setState({
      pendingEvent: {
        event: {
          id: 'e1_blessing_of_boats',
          kind: 'calendar',
          trigger: { phase: 'land' },
          once: false,
          textKey: 'event.e1_blessing_of_boats',
          choices: [
            {
              id: 'decorate',
              textKey: 'choice.e1_blessing_of_boats.decorate_the_boat',
              effects: [],
            },
          ],
        },
      },
    })
    const html = renderToString(React.createElement(EventModal))
    expect(html).toContain('<svg')
    expect(html).not.toContain('benedizione_barche_bellaria_1952.webp')
  })

  it('keeps the one 3D canvas fixed behind the UI', () => {
    const cssPath = join(process.cwd(), 'src', 'cartapesta', 'paper.css')
    const css = readFileSync(cssPath, 'utf-8')

    expect(css).toMatch(/\.cartapesta-canvas\s*\{[^}]*position:\s*fixed/)
    expect(css).toMatch(/\.cartapesta-canvas\s*\{[^}]*pointer-events:\s*none/)
    expect(css).toMatch(/\.cartapesta-canvas\s*\{[^}]*z-index:\s*0/)
  })
})
