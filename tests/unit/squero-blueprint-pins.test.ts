import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { useGameStore } from '../../src/app/store.js'
import { Language } from '../../src/i18n/types.js'
import { SqueroBlueprint } from '../../src/ui/screens/squero/SqueroBlueprint.js'
import { SqueroDiagnostics } from '../../src/ui/screens/squero/SqueroDiagnostics.js'
import { TeresinaBoatSvg } from '../../src/ui/screens/squero/TeresinaBoatSvg.js'

describe('Squero Blueprint Hotspots & Boat Detail', () => {
  it('aligns diagnostic pins accurately without colliding with heraldic emblem and includes gear pin', () => {
    useGameStore.getState().initGame('test-pins', 'e1')
    useGameStore.getState().setLanguage(Language.IT)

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

    // Pin 2 (sails) must not be centered right at 35% 38% which covers the heraldic emblem at (480, 290)
    expect(html).not.toMatch(/style="[^"]*left:\s*35%[^"]*top:\s*38%/)

    // Pin 3 (rudder) must not be placed at 10% which floats outside the rudder
    expect(html).not.toMatch(/style="[^"]*left:\s*10%/)

    // Pin 4 for fishing gear and deck tools must be present to map to diagnostic card 4
    expect(html).toContain('Punto 4: Attrezzi')
  })

  it('renders distinct color styling for each boat component pin and diagnostic badge', () => {
    useGameStore.getState().initGame('test-colors', 'e1')

    const blueprintHtml = renderToString(
      React.createElement(SqueroBlueprint, {
        activePin: null,
        onSelectPin: () => {},
        hullCond: 90,
        sailCond: 90,
        riggingCond: 90,
        gearCond: 90,
      }),
    )

    // Hotspot 1 (Scafo) = terracotta / primary-container
    expect(blueprintHtml).toContain('bg-primary-container')
    // Hotspot 2 (Vele) = ochre
    expect(blueprintHtml).toContain('bg-ochre')
    // Hotspot 3 (Timone & Cavi) = marine blue / tertiary-container
    expect(blueprintHtml).toContain('bg-tertiary-container')
    // Hotspot 4 (Attrezzatura) = teal / tertiary
    expect(blueprintHtml).toContain('bg-tertiary')

    const diagHtml = renderToString(
      React.createElement(SqueroDiagnostics, {
        activePin: null,
        hullCond: 90,
        sailCond: 90,
        riggingCond: 90,
        gearCond: 90,
        onRepair: () => {},
        onOpenSailEditor: () => {},
      }),
    )

    expect(diagHtml).toContain('bg-primary-container')
    expect(diagHtml).toContain('bg-ochre')
    expect(diagHtml).toContain('bg-tertiary-container')
    expect(diagHtml).toContain('bg-tertiary')
  })

  it('renders meter bars matching the color of each pin', () => {
    useGameStore.getState().initGame('test-meter-tones', 'e1')

    const blueprintHtml = renderToString(
      React.createElement(SqueroBlueprint, {
        activePin: null,
        onSelectPin: () => {},
        hullCond: 90,
        sailCond: 80,
        riggingCond: 70,
        gearCond: 60,
      }),
    )

    // Blueprint meter bars
    expect(blueprintHtml).toContain('meter-fill')
    expect(blueprintHtml).toContain('meter-fill-ochre')
    expect(blueprintHtml).toContain('meter-fill-blue')
    expect(blueprintHtml).toContain('meter-fill-teal')

    const diagHtml = renderToString(
      React.createElement(SqueroDiagnostics, {
        activePin: null,
        hullCond: 90,
        sailCond: 80,
        riggingCond: 70,
        gearCond: 60,
        onRepair: () => {},
        onOpenSailEditor: () => {},
      }),
    )

    // Diagnostics meter bars
    expect(diagHtml).toContain('meter-fill')
    expect(diagHtml).toContain('meter-fill-ochre')
    expect(diagHtml).toContain('meter-fill-blue')
    expect(diagHtml).toContain('meter-fill-teal')
  })

  it('renders rich technical details for Bragozzo construction blueprint', () => {
    useGameStore.getState().initGame('test-boat-detail', 'e1')
    const sail = useGameStore.getState().game.sail

    const svgHtml = renderToString(React.createElement(TeresinaBoatSvg, { sail }))

    // Must render traditional Venetian Bragozzo details
    expect(svgHtml).toContain('data-testid="construction-frames"')
    expect(svgHtml).toContain('data-testid="bragozzo-bow-eye"')
    expect(svgHtml).toContain('data-testid="fishing-winch"')
    expect(svgHtml).toContain('data-testid="reef-points"')
    expect(svgHtml).toContain('data-testid="sail-cloth-seams"')

    // Enhanced visual elements
    expect(svgHtml).toContain('data-testid="lagoon-water-ripples"')
    expect(svgHtml).toContain('data-testid="decorative-frieze"')
    expect(svgHtml).toContain('data-testid="compass-rose"')
  })
})
