/**
 * Hydrography and bar passage mechanics for Porto Canale di Bellaria (Canal Uso).
 * Calculates deterministic tidal levels, water depth over the mouth sandbar,
 * and keel safety clearance for the Bragozzo Teresina.
 */

export const BOAT_DRAFT_METERS = 0.85
export const BAR_BASE_DEPTH_METERS = 0.95
export const TIDE_AMPLITUDE_METERS = 0.45
export const KEEL_SAFETY_MARGIN_METERS = 0.2

export enum BarPassageStatus {
  Navigable = 'navigable',
  Caution = 'caution',
  Obstructed = 'obstructed',
}

export enum TidePhase {
  High = 'high',
  Low = 'low',
  Flowing = 'flowing',
  Ebbing = 'ebbing',
}

export interface CanalHydrography {
  readonly tideHeightMeters: number
  readonly barDepthMeters: number
  readonly keelClearanceMeters: number
  readonly tidePhase: TidePhase
  readonly status: BarPassageStatus
}

/**
 * Calculates current Canal Uso bar hydrography for a given calendar day.
 */
export function getCanalHydro(day: number): CanalHydrography {
  const tideCycle = (day * 1.75) % (Math.PI * 2)
  const rawTide = Math.sin(tideCycle) * TIDE_AMPLITUDE_METERS
  const tideHeightMeters = Math.round(rawTide * 100) / 100

  const barDepthMeters = Math.round((BAR_BASE_DEPTH_METERS + tideHeightMeters) * 100) / 100
  const keelClearanceMeters = Math.round((barDepthMeters - BOAT_DRAFT_METERS) * 100) / 100

  let tidePhase = TidePhase.Flowing
  const tideDerivative = Math.cos(tideCycle)

  if (tideHeightMeters >= 0.22) {
    tidePhase = TidePhase.High
  } else if (tideHeightMeters <= -0.22) {
    tidePhase = TidePhase.Low
  } else if (tideDerivative < 0) {
    tidePhase = TidePhase.Ebbing
  }

  let status = BarPassageStatus.Navigable
  if (keelClearanceMeters < 0.05) {
    status = BarPassageStatus.Obstructed
  } else if (keelClearanceMeters < KEEL_SAFETY_MARGIN_METERS) {
    status = BarPassageStatus.Caution
  }

  return {
    tideHeightMeters,
    barDepthMeters,
    keelClearanceMeters,
    tidePhase,
    status,
  }
}
