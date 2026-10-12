/**
 * Tests for public illustration assets and unified branding.
 * Asserts static assets exist for Vite and components use new design plates.
 */

import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AppTab, DayChoice, useGameStore } from '../../src/app/store.js'
import { TopNav } from '../../src/ui/components/TopNav.js'
import { DawnScreen } from '../../src/ui/screens/DawnScreen.js'
import { LandScreen } from '../../src/ui/screens/LandScreen.js'
import { MarketScreen } from '../../src/ui/screens/MarketScreen.js'
import { NightScreen } from '../../src/ui/screens/NightScreen.js'
import { SeaTableScreen } from '../../src/ui/screens/SeaTableScreen.js'
import { SortiePrepScreen } from '../../src/ui/screens/SortiePrepScreen.js'
import { EventModal } from '../../src/ui/components/EventModal.js'
import { SqueroScreen, SqueroTab } from '../../src/ui/screens/SqueroScreen.js'
import { SqueroBlueprint } from '../../src/ui/screens/squero/SqueroBlueprint.js'
import { TitleScreen } from '../../src/ui/screens/TitleScreen.js'

const PUBLIC_ILLUSTRATIONS_DIR = join(process.cwd(), 'public', 'assets', 'illustrations')

const EXPECTED_ILLUSTRATIONS = [
  'logo_emblem.svg',
  'bragozzo_teresina_chioggia_1952.webp',
  'bragozzo_teresina_alba_1952.webp',
  'bragozzo_teresina_pesca_mare_1952.webp',
  'uscita_alba_portocanale_1952.webp',
  'portocanale_bellaria_1952.webp',
  'portocanale_bellaria_notte_1952.webp',
  'portocanale_bellaria_notte_ormeggio_1952.webp',
  'portocanale_bellaria_notte_luna_1952.webp',
  'squero_murano_1948.webp',
  'squero_bellaria_calafato_1952.webp',
  'mending_nets_1952.webp',
  'pescheria_asta_banchina_1952.webp',
  'pescheria_scarico_autunno_1952.webp',
  'teresina_elevation_profile.webp',
  'burrasca_di_bora_1952.webp',
  'pesca_a_coccia_assunta_1952.webp',
  'pesca_a_coccia_manovra_1952.webp',
  'benedizione_barche_bellaria_1952.webp',
] as const

describe('Public illustrations and branding', () => {
  it('has all illustration assets in public directory for Vite', () => {
    for (const filename of EXPECTED_ILLUSTRATIONS) {
      const filePath = join(PUBLIC_ILLUSTRATIONS_DIR, filename)
      expect(existsSync(filePath)).toBe(true)
    }
  })

  it('renders logo on title screen minimal topnav', () => {
    useGameStore.setState({ activeTab: AppTab.Title })

    const html = renderToString(React.createElement(TopNav))

    expect(html).toContain('/assets/illustrations/logo_emblem.svg')
    expect(html).toContain('TERESINA')
  })

  it('renders dawn departure hero plate in title screen', () => {
    const html = renderToString(React.createElement(TitleScreen))
    expect(html).toContain('bragozzo_teresina_alba_1952.webp')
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

    // Must use technical blueprint SVG
    expect(html).toContain('teresina-blueprint-svg')

    // Must not contain the old hardcoded SVG boat line drawing viewBox
    expect(html).not.toContain('80 40 760 460')
  })

  it('renders elevation plate in dawn screen boat condition', () => {
    useGameStore.getState().initGame('test-dawn', 'e1')
    const html = renderToString(React.createElement(DawnScreen))
    expect(html).toContain('teresina_elevation_profile.webp')
  })

  it('renders and alternates sailing plates in sortie prep screen across calendar days', () => {
    useGameStore.getState().initGame('test-prep', 'e1')
    const htmlDay1 = renderToString(React.createElement(SortiePrepScreen))
    expect(htmlDay1).toContain('uscita_alba_portocanale_1952.webp')

    useGameStore.setState((s) => ({
      game: { ...s.game, date: { ...s.game.date, day: 2 } },
    }))
    const htmlDay2 = renderToString(React.createElement(SortiePrepScreen))
    expect(htmlDay2).toContain('bragozzo_teresina_chioggia_1952.webp')
  })

  it('renders and alternates sailing and fishing plates in sea table screen', () => {
    useGameStore.getState().initGame('test-sea', 'e1')
    useGameStore.getState().decideDay(DayChoice.Sea)
    useGameStore.getState().prepSortie({
      zone: 'sotto_costa',
      crew: ['bepi', 'nina'],
      paired: false,
      provisions: 'standard',
      fuel: 0,
    })
    const htmlDay1 = renderToString(React.createElement(SeaTableScreen))
    expect(htmlDay1).toContain('bragozzo_teresina_pesca_mare_1952.webp')

    useGameStore.setState((s) => ({
      game: { ...s.game, date: { ...s.game.date, day: 2 } },
    }))
    const htmlDay2 = renderToString(React.createElement(SeaTableScreen))
    expect(htmlDay2).toContain('bragozzo_teresina_chioggia_1952.webp')
  })

  it('renders harbor plate in land screen and alternates pescheria plates in market screen', () => {
    useGameStore.getState().initGame('test-land', 'e1')
    const landHtml = renderToString(React.createElement(LandScreen))
    expect(landHtml).toContain('portocanale_bellaria_1952.webp')

    const marketDay1Html = renderToString(React.createElement(MarketScreen))
    expect(marketDay1Html).toContain('pescheria_asta_banchina_1952.webp')

    // Advance calendar day to verify market plate alternation
    useGameStore.setState((s) => ({
      game: { ...s.game, date: { ...s.game.date, day: 2 } },
    }))
    const marketDay2Html = renderToString(React.createElement(MarketScreen))
    expect(marketDay2Html).toContain('pescheria_scarico_autunno_1952.webp')
  })

  it('renders and alternates night harbor plates across calendar days in night screen', () => {
    useGameStore.getState().initGame('test-night', 'e1')
    const nightDay1Html = renderToString(React.createElement(NightScreen))
    expect(nightDay1Html).toContain('portocanale_bellaria_notte_1952.webp')

    // Advance calendar day to verify plate alternation
    useGameStore.setState((s) => ({
      game: { ...s.game, date: { ...s.game.date, day: 2 } },
    }))
    const nightDay2Html = renderToString(React.createElement(NightScreen))
    expect(nightDay2Html).toContain('portocanale_bellaria_notte_ormeggio_1952.webp')

    useGameStore.setState((s) => ({
      game: { ...s.game, date: { ...s.game.date, day: 3 } },
    }))
    const nightDay3Html = renderToString(React.createElement(NightScreen))
    expect(nightDay3Html).toContain('portocanale_bellaria_notte_luna_1952.webp')
  })

  it('renders squero calafato plate in squero repairs tab', () => {
    useGameStore.getState().initGame('test-squero', 'e1')
    const html = renderToString(
      React.createElement(SqueroScreen, { initialTab: SqueroTab.Repairs }),
    )
    expect(html).toContain('squero_bellaria_calafato_1952.webp')
  })

  it('renders burrasca di bora plate in sea table during high tension storm', () => {
    useGameStore.getState().initGame('test-sea-storm', 'e1')
    useGameStore.getState().decideDay(DayChoice.Sea)
    useGameStore.getState().prepSortie({
      zone: 'sotto_costa',
      crew: ['bepi', 'nina'],
      paired: false,
      provisions: 'standard',
      fuel: 0,
    })
    const store = useGameStore.getState()
    if (store.game.sortie) {
      store.game.sortie.tension = 8
    }
    const html = renderToString(React.createElement(SeaTableScreen))
    expect(html).toContain('burrasca_di_bora_1952.webp')
  })

  it('renders and alternates pesca a coccia plates in sea table during paired sortie', () => {
    useGameStore.getState().initGame('test-sea-paired', 'e1')
    useGameStore.getState().decideDay(DayChoice.Sea)
    useGameStore.getState().prepSortie({
      zone: 'mezzo',
      crew: ['bepi', 'nina', 'tonino'],
      paired: true,
      provisions: 'standard',
      fuel: 0,
    })
    const htmlDay1 = renderToString(React.createElement(SeaTableScreen))
    expect(htmlDay1).toContain('pesca_a_coccia_assunta_1952.webp')

    useGameStore.setState((s) => ({
      game: { ...s.game, date: { ...s.game.date, day: 2 } },
    }))
    const htmlDay2 = renderToString(React.createElement(SeaTableScreen))
    expect(htmlDay2).toContain('pesca_a_coccia_manovra_1952.webp')
  })

  it('renders benedizione barche plate in event modal for blessing event', () => {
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
    expect(html).toContain('benedizione_barche_bellaria_1952.webp')
  })

  it('has high-resolution illustration assets larger than 1000px', async () => {
    const sharp = (await import('sharp')).default
    for (const filename of EXPECTED_ILLUSTRATIONS) {
      if (filename.endsWith('.svg')) continue
      const filePath = join(PUBLIC_ILLUSTRATIONS_DIR, filename)
      const meta = await sharp(filePath).metadata()
      expect(meta.width).toBeGreaterThanOrEqual(1000)
      expect(meta.height).toBeGreaterThanOrEqual(600)
    }
  })

  it('prevents image degradation and cropping with aspect ratio and object-contain', () => {
    const cssPath = join(process.cwd(), 'src', 'styles.css')
    const css = readFileSync(cssPath, 'utf-8')

    // 1. .plate-img must use object-contain to avoid cutting off image edges
    expect(css).toMatch(/\.plate-img\s*\{[^}]*object-contain/)
    expect(css).not.toMatch(/\.plate-img\s*\{[^}]*object-cover/)

    // 2. .canvas-viewport must allow large display with max-w-4xl and native 1376/768 aspect ratio
    expect(css).toMatch(/\.canvas-viewport\s*\{[^}]*max-w-4xl/)
    expect(css).toMatch(/\.canvas-viewport\s*\{[^}]*aspect-plate/)

    // 3. Rendered screens must not override with object-cover
    const nightHtml = renderToString(React.createElement(NightScreen))
    expect(nightHtml).not.toContain('object-cover')

    const seaHtml = renderToString(React.createElement(SeaTableScreen))
    expect(seaHtml).not.toContain('object-cover')
  })
})
