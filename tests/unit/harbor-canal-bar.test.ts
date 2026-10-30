import { describe, expect, it } from 'vitest'
import {
  BarPassageStatus,
  TidePhase,
  getCanalHydro,
} from '../../src/core/harbor/canalBar.js'
import { CANAL } from '../../src/core/balance.js'

describe('Canal Uso Hydrography and Bar Passage', () => {
  it('calculates deterministic tide and bar water depth', () => {
    const hydroDay1 = getCanalHydro(1)
    const hydroDay1Repeat = getCanalHydro(1)

    expect(hydroDay1.tideHeightMeters).toBe(hydroDay1Repeat.tideHeightMeters)
    expect(hydroDay1.barDepthMeters).toBe(hydroDay1Repeat.barDepthMeters)
    expect(hydroDay1.keelClearanceMeters).toBe(
      Math.round((hydroDay1.barDepthMeters - CANAL.boatDraftMeters) * 100) / 100,
    )
  })

  it('determines valid tide phase and passage status', () => {
    const days = [1, 2, 3, 4, 5, 6, 7, 8]
    const validPhases = Object.values(TidePhase)
    const validStatuses = Object.values(BarPassageStatus)

    for (const day of days) {
      const hydro = getCanalHydro(day)
      expect(validPhases).toContain(hydro.tidePhase)
      expect(validStatuses).toContain(hydro.status)
      expect(hydro.barDepthMeters).toBeGreaterThan(0)
    }
  })
})
