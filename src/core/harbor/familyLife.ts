/**
 * Family life and household decisions in Borgo Marina (Hogar Scarpa).
 * Rewards resting, net-mending, and community bonds ashore.
 */

export enum FamilyActivity {
  Meal = 'meal',
  Mending = 'mending',
  Community = 'community',
}

export const MEAL_MORALE_BOOST = 6
export const MENDING_GEAR_BOOST = 12
export const COMMUNITY_REP_BOOST = 2

export interface FamilyActivityResult {
  readonly moraleDelta: number
  readonly gearDelta: number
  readonly villageRepDelta: number
  readonly activity: FamilyActivity
}

/**
 * Calculates outcomes of family and household activities in Borgo Marina.
 */
export function getFamilyResult(act: FamilyActivity): FamilyActivityResult {
  if (act === FamilyActivity.Meal) {
    return {
      moraleDelta: MEAL_MORALE_BOOST,
      gearDelta: 0,
      villageRepDelta: 0,
      activity: act,
    }
  }

  if (act === FamilyActivity.Mending) {
    return {
      moraleDelta: 0,
      gearDelta: MENDING_GEAR_BOOST,
      villageRepDelta: 0,
      activity: act,
    }
  }

  return {
    moraleDelta: 0,
    gearDelta: 0,
    villageRepDelta: COMMUNITY_REP_BOOST,
    activity: act,
  }
}
