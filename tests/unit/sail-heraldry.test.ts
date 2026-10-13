/**
 * Unit tests for the Sail Heraldry Studio (Bottega Vele).
 */

import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { useGameStore } from '../../src/app/store.js'
import { formatWorkshopEntry } from '../../src/i18n/index.js'
import { Language } from '../../src/i18n/types.js'
import {
  calcRepaintCost,
  fromSailColor,
  fromSailSymbol,
  HERALDIC_EMBLEMS,
  HERALDIC_PATTERNS,
  HISTORICAL_PRESETS,
  HeraldicEmblem,
  sailColorFillClass,
  sailColorStrokeClass,
  toSailColor,
  toSailSymbol,
} from '../../src/ui/screens/squero/heraldic.js'
import { SailPreviewSvg } from '../../src/ui/screens/squero/SailPreviewSvg.js'
import { TeresinaBoatSvg } from '../../src/ui/screens/squero/TeresinaBoatSvg.js'
import type { SailDesign } from '../../src/core/types.js'

describe('Sail Heraldry Domain & Converters', () => {
  it('maps all heraldic symbols bidirectionally', () => {
    const symbols = [
      { emblem: HeraldicEmblem.Sun, symbol: 'sun_wheel' },
      { emblem: HeraldicEmblem.Star, symbol: 'star' },
      { emblem: HeraldicEmblem.Anchor, symbol: 'anchor' },
      { emblem: HeraldicEmblem.Stripes, symbol: 'cross' },
      { emblem: HeraldicEmblem.Oculus, symbol: 'oculus' },
      { emblem: HeraldicEmblem.Fish, symbol: 'fish' },
      { emblem: HeraldicEmblem.Moon, symbol: 'moon' },
      { emblem: HeraldicEmblem.Heart, symbol: 'heart' },
      { emblem: HeraldicEmblem.Pentacle, symbol: 'pentacle' },
      { emblem: HeraldicEmblem.Initials, symbol: 'initials' },
    ] as const

    for (const item of symbols) {
      expect(toSailSymbol(item.emblem)).toBe(item.symbol)
      expect(fromSailSymbol(item.symbol)).toBe(item.emblem)
    }
  })

  it('maps adriatic blue and classic mineral pigments bidirectionally', () => {
    expect(toSailColor('blue')).toBe('adriatic_blue')
    expect(fromSailColor('adriatic_blue')).toBe('blue')

    expect(toSailColor('terracotta')).toBe('brick_red')
    expect(fromSailColor('brick_red')).toBe('terracotta')

    expect(toSailColor('pitch')).toBe('pitch_black')
    expect(fromSailColor('pitch_black')).toBe('pitch')

    expect(toSailColor('lime')).toBe('salt_white')
    expect(fromSailColor('salt_white')).toBe('lime')

    expect(toSailColor('ochre')).toBe('ochre')
    expect(fromSailColor('ochre')).toBe('ochre')
  })

  it('includes complete set of emblems and patterns', () => {
    expect(HERALDIC_EMBLEMS.length).toBe(10)
    expect(HERALDIC_PATTERNS.length).toBe(7)
  })

  it('calculates yard repaint cost with era multiplier', () => {
    expect(calcRepaintCost('e1')).toBe(8)
    expect(calcRepaintCost('e2')).toBe(9)
    expect(calcRepaintCost('e3')).toBe(12)
    expect(calcRepaintCost('e4')).toBe(16)
  })

  it('includes historical Chioggia lineage presets, named by the catalog', () => {
    expect(HISTORICAL_PRESETS.length).toBeGreaterThanOrEqual(4)

    for (const preset of HISTORICAL_PRESETS) {
      // The module carries geometry and colour only. The lineage's name and
      // family are catalog entries keyed by `id`, and the i18n guard checks
      // every one of them is translated (`i18n-screens.test.tsx`).
      expect(preset.id.length).toBeGreaterThan(0)
      expect(preset.baseColor).toBeDefined()
      expect(preset.pattern).toBeDefined()
      expect(preset.symbol).toBeDefined()
      expect(preset.symbolPosition).toBeDefined()
    }
  })
})

describe('SailPreviewSvg Procedural Rendering', () => {
  it('renders geometric patterns and seam lines correctly', () => {
    const testSail: SailDesign = {
      baseColor: 'ochre',
      pattern: 'quarters',
      patternColor: 'brick_red',
      symbol: 'sun_wheel',
      symbolColor: 'pitch_black',
      symbolPosition: 'center',
    }

    const html = renderToString(
      React.createElement(SailPreviewSvg, {
        sail: testSail,
        ariaLabel: 'Vela di prova',
      }),
    )

    expect(html).toContain('<svg')
    expect(html).toContain('mainsail-preview-svg')
    expect(html).toContain('fill-ochre')
    expect(html).toContain('fill-brick_red')
    expect(html).toContain('data-testid="sun-emblem"')
  })

  it('renders monogram when symbol is initials', () => {
    const testSail: SailDesign = {
      baseColor: 'salt_white',
      pattern: 'vertical_split',
      patternColor: 'adriatic_blue',
      symbol: 'initials',
      symbolColor: 'brick_red',
      symbolPosition: 'upper',
    }

    const html = renderToString(
      React.createElement(SailPreviewSvg, {
        sail: testSail,
        monogram: 'AB',
        isForesail: true,
      }),
    )

    expect(html).toContain('foresail-preview-svg')
    expect(html).toContain('data-testid="initials-emblem"')
    expect(html).toContain('AB')
  })
})

describe('Store updateSailDesign integration with yard fees', () => {
  it('updates sail, deducts cash if cost provided, and logs entry in workshopLog', () => {
    useGameStore.getState().initGame('test-sail-store', 'e1')

    const initialCash = useGameStore.getState().game.cash
    const newSail: SailDesign = {
      baseColor: 'adriatic_blue',
      pattern: 'diagonal',
      patternColor: 'salt_white',
      symbol: 'anchor',
      symbolColor: 'brick_red',
      symbolPosition: 'center',
    }

    const cost = 8
    useGameStore.getState().updateSailDesign(newSail, cost)

    const updatedGame = useGameStore.getState().game
    expect(updatedGame.sail).toEqual(newSail)
    expect(updatedGame.cash).toBe(Math.max(0, initialCash - cost))

    // The register lives in GameState and persists with the save. It stores the
    // key and the fee, not the prose: the line is rendered from the catalog.
    const latestLog = useGameStore.getState().game.workshopLog[0]
    expect(latestLog?.placeKey).toBe('squero.yards.sailLoft')
    expect(latestLog?.costCoins).toBe(8)

    const line = latestLog ? formatWorkshopEntry(Language.EN, latestLog) : null
    expect(line?.place).toBe('Chioggia Sail Loft')
    expect(line?.text).toContain('anchor')
    expect(line?.text).toContain('diagonal')
  })
})

describe('Sail Visual Hierarchy & Pigment Token Rigor', () => {
  it('maps adriatic blue to cool marine tertiary token rather than primary red', () => {
    expect(sailColorFillClass('adriatic_blue')).toBe('fill-tertiary')
    expect(sailColorStrokeClass('adriatic_blue')).toBe('stroke-tertiary')
    expect(sailColorStrokeClass('brick_red')).toBe('stroke-brick_red')
    expect(sailColorStrokeClass('pitch_black')).toBe('stroke-on-surface')
  })

  it('renders emblem charge with dynamic symbolColor in SailPreviewSvg', () => {
    const blueStarSail: SailDesign = {
      baseColor: 'ochre',
      pattern: 'none',
      patternColor: 'salt_white',
      symbol: 'star',
      symbolColor: 'adriatic_blue',
      symbolPosition: 'center',
    }

    const html = renderToString(
      React.createElement(SailPreviewSvg, {
        sail: blueStarSail,
      }),
    )

    expect(html).toContain('data-testid="star-emblem"')
    expect(html).toContain('fill-tertiary')
  })

  it('reflects sail pattern and symbol position dynamically in TeresinaBoatSvg', () => {
    const plainSail: SailDesign = {
      baseColor: 'ochre',
      pattern: 'none',
      patternColor: 'salt_white',
      symbol: 'moon',
      symbolColor: 'pitch_black',
      symbolPosition: 'upper',
    }

    const html = renderToString(
      React.createElement(TeresinaBoatSvg, {
        sail: plainSail,
      }),
    )

    expect(html).toContain('data-testid="moon-emblem"')
    expect(html).toContain('fill-on-surface')
    // When pattern is 'none', no decorative stripe band should be drawn
    expect(html).not.toContain('M 358 340 L 632 230 L 623 380 L 370 445 Z')
  })
})
