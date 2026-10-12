/**
 * Dynamic marine weather hazards and atmospheric pressure mechanics.
 * Encapsulates Adriatic micro-fronts (Bora, Scirocco, Caligo) and sail wear.
 */

import type { ComponentId, SailTrim } from '../types.js'

export enum WeatherHazard {
  None = 'none',
  BoraGusts = 'bora_gusts',
  SciroccoSwell = 'scirocco_swell',
  CaligoFog = 'caligo_fog',
}

export enum BarometerTrend {
  Rising = 'rising',
  Stable = 'stable',
  Falling = 'falling',
  Plummeting = 'plummeting',
}

export interface HazardWearImpact {
  readonly component: ComponentId
  readonly wearPoints: number
}

const TENSION_STABLE_MAX = 3
const TENSION_FALLING_MAX = 7
const SCIROCCO_EXTRA_STAMINA = 2
const CALIGO_CATCH_MODIFIER = 0.65
const BORA_SAIL_WEAR = 2
const BORA_MAST_WEAR = 1

/**
 * Calculates barometer pressure trend based on sea table tension.
 * Tension < 4 is stable/rising; 4-7 is falling; >= 8 is plummeting (squall risk).
 */
export function getBarometerTrend(tension: number): BarometerTrend {
  if (tension <= 1) {
    return BarometerTrend.Rising
  }

  if (tension <= TENSION_STABLE_MAX) {
    return BarometerTrend.Stable
  }

  if (tension <= TENSION_FALLING_MAX) {
    return BarometerTrend.Falling
  }

  return BarometerTrend.Plummeting
}

/**
 * Calculates component wear deltas triggered by weather hazards and sail trim.
 * Unreefed sails during severe Bora gusts cause excess rig stress.
 */
export function getHazardWear(hazard: WeatherHazard, trim: SailTrim): readonly HazardWearImpact[] {
  if (hazard !== WeatherHazard.BoraGusts) {
    return []
  }

  if (trim === 'reefed') {
    return []
  }

  const sailWear: HazardWearImpact = {
    component: 'sails',
    wearPoints: BORA_SAIL_WEAR,
  }

  if (trim === 'full') {
    const rigWear: HazardWearImpact = {
      component: 'rigging',
      wearPoints: BORA_MAST_WEAR,
    }
    return [sailWear, rigWear]
  }

  return [sailWear]
}

/**
 * Computes haul stamina drain adjusted for rough Scirocco swells.
 */
export function getHaulStamina(baseCost: number, hazard: WeatherHazard): number {
  if (hazard === WeatherHazard.SciroccoSwell) {
    return baseCost + SCIROCCO_EXTRA_STAMINA
  }

  return baseCost
}

/**
 * Catch and dredging yield modifier under dense Adriatic fog (Caligo).
 */
export function getHaulEfficiency(hazard: WeatherHazard): number {
  if (hazard === WeatherHazard.CaligoFog) {
    return CALIGO_CATCH_MODIFIER
  }

  return 1.0
}
