import { describe, expect, it, vi } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { useGameStore } from '../../src/app/store.js'
import { Language } from '../../src/i18n/types.js'
import { SqueroBlueprint } from '../../src/ui/screens/squero/SqueroBlueprint.js'
import { TeresinaBoatSvg } from '../../src/ui/screens/squero/TeresinaBoatSvg.js'
import {
  fromSailColor,
  fromSailSymbol,
  toSailColor,
  toSailSymbol,
  HeraldicEmblem,
} from '../../src/ui/screens/squero/heraldic.js'

describe('SqueroBlueprint SVG Heraldic Sail Integration', () => {
  it('renders dynamic SVG boat with active sail colors and emblem', () => {
    useGameStore.getState().initGame('test-blueprint-svg', 'e1')
    // The blueprint's words now come from the catalog, so the probes below pin
    // the language they were written against.
    useGameStore.getState().setLanguage(Language.IT)

    useGameStore.getState().updateSailDesign({
      baseColor: 'salt_white',
      pattern: 'bands_2',
      patternColor: 'pitch_black',
      symbol: 'anchor',
      symbolColor: 'pitch_black',
      symbolPosition: 'center',
    })

    const onSelectPin = vi.fn()
    const html = renderToString(
      React.createElement(SqueroBlueprint, {
        activePin: 2,
        onSelectPin,
        hullCond: 88,
        sailCond: 82,
        riggingCond: 90,
        gearCond: 85,
      }),
    )

    // Must render SVG boat and NOT the static webp plate
    expect(html).toContain('<svg')
    expect(html).toContain('teresina-blueprint-svg')
    expect(html).toContain('fill-surface-container-lowest')
    expect(html).toContain('fill-on-surface')

    // Must show anchor emblem
    expect(html).toContain('data-testid="anchor-emblem"')

    // Must display dynamic sail label in the top chip
    expect(html).toContain('Bianco Calce')
    expect(html).toContain('Nero Pece')
    expect(html).toContain('Croce e Ancora')

    // Diagnostic pins must exist and active pin has highlight class
    expect(html).toContain('Punto 1: Scafo')
    expect(html).toContain('Punto 2: Vele')
    expect(html).toContain('Punto 3: Manovre')
    expect(html).toContain('ring-4 ring-primary-fixed-dim')
  })

  it('correctly maps heraldic colors and emblems bidirectionally', () => {
    expect(toSailColor('terracotta')).toBe('brick_red')
    expect(fromSailColor('brick_red')).toBe('terracotta')

    expect(toSailColor('pitch')).toBe('pitch_black')
    expect(fromSailColor('pitch_black')).toBe('pitch')

    expect(toSailColor('lime')).toBe('salt_white')
    expect(fromSailColor('salt_white')).toBe('lime')

    expect(toSailColor('ochre')).toBe('ochre')
    expect(fromSailColor('ochre')).toBe('ochre')

    expect(toSailSymbol(HeraldicEmblem.Star)).toBe('star')
    expect(fromSailSymbol('star')).toBe(HeraldicEmblem.Star)

    expect(toSailSymbol(HeraldicEmblem.Anchor)).toBe('anchor')
    expect(fromSailSymbol('anchor')).toBe(HeraldicEmblem.Anchor)

    expect(toSailSymbol(HeraldicEmblem.Stripes)).toBe('cross')
    expect(fromSailSymbol('cross')).toBe(HeraldicEmblem.Stripes)
  })

  it('positions sail emblems at the vertical geometric center of sails', () => {
    const htmlCenter = renderToString(
      React.createElement(TeresinaBoatSvg, {
        sail: {
          baseColor: 'ochre',
          pattern: 'bands_2',
          patternColor: 'pitch_black',
          symbol: 'sun_wheel',
          symbolColor: 'pitch_black',
          symbolPosition: 'center',
        },
      }),
    )

    // Mainsail geometric center (y: 348) and Foresail geometric center (y: 363)
    expect(htmlCenter).toContain('translate(485, 348)')
    expect(htmlCenter).toContain('translate(965, 363)')
  })
})
