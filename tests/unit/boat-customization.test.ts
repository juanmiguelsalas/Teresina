import { describe, expect, it } from 'vitest'
import {
  applyVisuals,
  type BoatCustomization,
  BowEmblem,
  DeckHardware,
  getCustomizationCost,
  getDefaultVisuals,
  HullFinish,
} from '../../src/core/squero/customization.js'
import { BoatRenderer } from '../../src/render/pixi/BoatRenderer.js'

describe('boat customization in Squero and visual rendering', () => {
  it('provides default visual configuration', () => {
    const defaults = getDefaultVisuals()
    expect(defaults.bowEmblem).toBe(BowEmblem.TraditionalEye)
    expect(defaults.hullFinish).toBe(HullFinish.WarmWalnut)
    expect(defaults.deckHardware).toBe(DeckHardware.Standard)
  })

  it('calculates workshop costs when switching finishes and emblems', () => {
    const current = getDefaultVisuals()
    const cost = getCustomizationCost(current, {
      bowEmblem: BowEmblem.GoldenStar,
      hullFinish: HullFinish.AdriaticTeal,
      deckHardware: DeckHardware.BrassLantern,
    })

    // 20 (emblem) + 35 (hull finish) + 20 (lantern) = 75
    expect(cost).toBe(75)
  })

  it('applies visual changes immutably', () => {
    const base = getDefaultVisuals()
    const modified = applyVisuals(base, {
      bowEmblem: BowEmblem.PeaceDove,
      hullFinish: HullFinish.BlackPitchOchre,
    })

    expect(modified.bowEmblem).toBe(BowEmblem.PeaceDove)
    expect(modified.hullFinish).toBe(HullFinish.BlackPitchOchre)
    expect(modified.deckHardware).toBe(DeckHardware.Standard)
  })

  it('renders boat container with custom visual options without throwing', () => {
    const custom: BoatCustomization = {
      bowEmblem: BowEmblem.Archangel,
      hullFinish: HullFinish.BlackPitchOchre,
      deckHardware: DeckHardware.BrassLantern,
      pennantColor: 'brick_red',
    }

    const container = BoatRenderer.renderBoat({
      boat: {
        condition: { hull: 100, rigging: 100, sails: 100, paint: 100, gear: 100, engine: 100 },
        hi: { hull: 100, rigging: 100, sails: 100, paint: 100 },
        hold: 8,
        hasEngine: false,
        hasIceBox: false,
        hasRadio: false,
        gearType: 'net',
        fiberglass: false,
        syntheticSails: false,
      },
      sails: {
        baseColor: 'ochre',
        pattern: 'none',
        patternColor: 'ochre',
        symbol: 'cross',
        symbolColor: 'pitch_black',
        symbolPosition: 'center',
      },
      scars: [],
      era: 'e1',
      customization: custom,
    })

    expect(container).toBeDefined()
    expect(container.children.length).toBeGreaterThan(0)
  })
})
