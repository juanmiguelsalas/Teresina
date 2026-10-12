import { describe, expect, it } from 'vitest'
import { calcCatchWeight } from '../../src/core/sea/catch.js'
import {
  seaStep,
  type SeaInput,
  type SeaStreams,
  type SeaContext,
} from '../../src/core/sea/sortie.js'
import type {
  BoatState,
  FamilyState,
  GameState,
  SortieCrate,
  SortieState,
} from '../../src/core/types.js'
import type { FleetDay } from '../../src/core/sea/fleet.js'

describe('Fish Catch Records', () => {
  it('calculates reproducible specimen weight based on size and base value', () => {
    const weightS = calcCatchWeight('turbot', 'S')
    const weightM = calcCatchWeight('turbot', 'M')
    const weightL = calcCatchWeight('turbot', 'L')

    expect(weightS).toBeGreaterThan(0)
    expect(weightM).toBeGreaterThan(weightS)
    expect(weightL).toBeGreaterThan(weightM)
  })

  it('updates state.speciesRecords on landing a larger specimen', () => {
    const testCrate: SortieCrate = {
      cardId: 'c1',
      species: 'turbot',
      size: 'L',
      value: 10,
    }

    const mockState: Partial<GameState> = {
      era: 'e1',
      date: { year: 1952, season: 'spring', day: 1 },
      catchStore: [],
      speciesRecords: {},
      boat: {
        condition: { hull: 100, rigging: 100, sails: 100, gear: 100, paint: 100 },
        hi: { hull: 100, rigging: 100, sails: 100, paint: 100 },
        hasEngine: false,
        gearType: 'trawl',
      } as unknown as BoatState,
      family: { morale: 60, crew: [] } as unknown as FamilyState,
      sortie: {
        zone: 'largo',
        day: 1,
        block: 3,
        hold: [testCrate],
        revealed: [],
        weather: [],
        cardCounter: 0,
        stamina: 5,
        tack: 'free',
        reefed: 'full',
        sailDamageRisk: 0,
      } as unknown as SortieState,
    }

    const input: SeaInput = {
      state: mockState as GameState,
      streams: {
        weather: { next: () => 0.5 },
        catch: { next: () => 0.5 },
        events: { next: () => 0.5 },
        fleet: { next: () => 0.5 },
      } as unknown as SeaStreams,
      context: {
        dayDeck: [],
        fleet: {} as unknown as FleetDay,
        initialWind: 'calm',
      } as unknown as SeaContext,
    }

    const result = seaStep(input, { type: 'RETURN' })

    const expectedWeight = calcCatchWeight('turbot', 'L')
    expect(result.state.speciesRecords).toBeDefined()
    expect(result.state.speciesRecords?.turbot?.maxWeightKg).toBe(expectedWeight)
    expect(result.state.speciesRecords?.turbot?.year).toBe(1952)
  })
})
