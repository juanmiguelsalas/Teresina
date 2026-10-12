import { describe, expect, it } from 'vitest'
import {
  applyVisuals,
  BowEmblem,
  DeckHardware,
  getCustomizationCost,
  getDefaultVisuals,
  HullFinish,
} from '../../src/core/squero/customization.js'

describe('boat customization in the Squero', () => {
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
})
