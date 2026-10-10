import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { useGameStore } from '../../src/app/store.js'
import { SqueroBlueprint } from '../../src/ui/screens/squero/SqueroBlueprint.js'
import { TeresinaBoatSvg } from '../../src/ui/screens/squero/TeresinaBoatSvg.js'

describe('Squero Blueprint Hotspots & Boat Detail', () => {
  it('aligns diagnostic pins accurately without colliding with heraldic emblem and includes gear pin', () => {
    useGameStore.getState().initGame('test-pins', 'e1')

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
  })
})
