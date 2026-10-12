/**
 * Visual boat customization options and Squero workshop art modifications.
 * Allows equipping ocular bow amulets, hull finishes, and brass stern lanterns.
 */

export enum BowEmblem {
  TraditionalEye = 'traditional_eye',
  PeaceDove = 'peace_dove',
  Archangel = 'archangel',
  GoldenStar = 'golden_star',
}

export enum HullFinish {
  WarmWalnut = 'warm_walnut',
  BlackPitchOchre = 'black_pitch_ochre',
  AdriaticTeal = 'adriatic_teal',
}

export enum DeckHardware {
  Standard = 'standard',
  BrassLantern = 'brass_lantern',
  RiggedFrames = 'rigged_frames',
}

export interface BoatCustomization {
  readonly bowEmblem: BowEmblem
  readonly hullFinish: HullFinish
  readonly deckHardware: DeckHardware
  readonly pennantColor: string
}

const BASE_UPGRADE_COST = 20
const FINISH_UPGRADE_COST = 35

/**
 * Returns baseline visual configuration for the Bragozzo Teresina.
 */
export function getDefaultVisuals(): BoatCustomization {
  return {
    bowEmblem: BowEmblem.TraditionalEye,
    hullFinish: HullFinish.WarmWalnut,
    deckHardware: DeckHardware.Standard,
    pennantColor: 'brick_red',
  }
}

/**
 * Calculates Squero craftsman fee for modifying boat appearance.
 */
export function getCustomizationCost(
  current: BoatCustomization,
  target: Partial<BoatCustomization>,
): number {
  let cost = 0

  if (target.bowEmblem !== undefined && target.bowEmblem !== current.bowEmblem) {
    cost += BASE_UPGRADE_COST
  }

  if (target.hullFinish !== undefined && target.hullFinish !== current.hullFinish) {
    cost += FINISH_UPGRADE_COST
  }

  if (target.deckHardware !== undefined && target.deckHardware !== current.deckHardware) {
    cost += BASE_UPGRADE_COST
  }

  return cost
}

/**
 * Applies visual modifications and returns immutable updated customization state.
 */
export function applyVisuals(
  current: BoatCustomization,
  updates: Partial<BoatCustomization>,
): BoatCustomization {
  return {
    bowEmblem: updates.bowEmblem ?? current.bowEmblem,
    hullFinish: updates.hullFinish ?? current.hullFinish,
    deckHardware: updates.deckHardware ?? current.deckHardware,
    pennantColor: updates.pennantColor ?? current.pennantColor,
  }
}
