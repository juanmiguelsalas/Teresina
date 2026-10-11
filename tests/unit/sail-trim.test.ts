import { describe, expect, it } from 'vitest'
import { seaStep } from '../../src/core/sea/sortie.js'
import type { Action, ZoneId } from '../../src/core/types.js'
import { makeDay, type DayHarness } from '../helpers/state.js'

function prepAction(zone: ZoneId = 'mezzo'): Extract<Action, { type: 'PREP_SORTIE' }> {
  return {
    type: 'PREP_SORTIE',
    zone,
    crew: ['bepi'],
    paired: false,
    provisions: 'standard',
    fuel: 0,
  }
}

function startSortie(zone: ZoneId = 'mezzo'): DayHarness {
  const day = makeDay()
  seaStep(day, prepAction(zone))
  return day
}

describe('Sail Trim and Point of Sail', () => {
  it('initializes sortie with balanced trim and beam heading', () => {
    const day = startSortie('mezzo')
    const sortie = day.state.sortie!

    expect(sortie.sailTrim).toBe('balanced')
    expect(sortie.tackHeading).toBe('beam')
  })

  it('updates trim and heading on SET_SAIL_TRIM action', () => {
    const day = startSortie('mezzo')

    const result = seaStep(day, {
      type: 'SET_SAIL_TRIM',
      trim: 'full',
      heading: 'bow',
    })

    const sortie = result.state.sortie!
    expect(sortie.sailTrim).toBe('full')
    expect(sortie.tackHeading).toBe('bow')

    const trimmedEvent = result.emitted.find((e) => e.type === 'SAIL_TRIMMED')
    expect(trimmedEvent).toBeDefined()
    expect(trimmedEvent).toMatchObject({
      type: 'SAIL_TRIMMED',
      trim: 'full',
      heading: 'bow',
    })
  })

  it('deducts crew stamina when reefing sails', () => {
    const day = startSortie('mezzo')
    const initialStamina = day.state.sortie!.stamina

    const result = seaStep(day, {
      type: 'SET_SAIL_TRIM',
      trim: 'reefed',
      heading: 'beam',
    })

    const sortie = result.state.sortie!
    expect(sortie.sailTrim).toBe('reefed')
    expect(sortie.stamina).toBe(initialStamina - 1)
  })

  it('does not deduct extra stamina if already reefed', () => {
    const day = startSortie('mezzo')

    seaStep(day, {
      type: 'SET_SAIL_TRIM',
      trim: 'reefed',
      heading: 'beam',
    })
    const staminaAfterReef = day.state.sortie!.stamina

    seaStep(day, {
      type: 'SET_SAIL_TRIM',
      trim: 'reefed',
      heading: 'quarter',
    })

    expect(day.state.sortie!.stamina).toBe(staminaAfterReef)
  })

  it('applies heading tension modifiers when hauling nets', () => {
    const day = startSortie('sotto_costa')

    // Set heading to quarter (broad reach relieves tension)
    seaStep(day, {
      type: 'SET_SAIL_TRIM',
      trim: 'balanced',
      heading: 'quarter',
    })

    day.state.sortie!.tension = 4
    const initialTension = day.state.sortie!.tension

    seaStep(day, { type: 'HAUL' })

    // Haul with quarter heading relieves 1 tension
    expect(day.state.sortie!.tension).toBe(initialTension - 1)
  })
})
