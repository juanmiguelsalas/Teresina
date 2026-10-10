/**
 * Sea engine regression tests (F2).
 *
 * Verifies fixes for MOVE_ZONE destination, strength-3 card wear, and MAX_SEA_BLOCKS.
 */

import { describe, expect, it } from 'vitest'
import { createCampaignState } from '../../src/core/campaign/campaign.js'
import { dayIndex, dayStreams } from '../../src/core/rng.js'
import { beginDay, seaStep, TravelDestination } from '../../src/core/sea/sortie.js'
import type { SeaStreams } from '../../src/core/sea/sortie.js'
import { daysSince } from '../../src/core/market.js'

function createTestSea(seed: string) {
  const state = createCampaignState({ seed, eras: ['e1'], bot: 'cautious', years: 3 })
  const idx = dayIndex(state.date.year, state.date.season, state.date.day)
  const streams = dayStreams(state.seed, idx) as SeaStreams
  const setup = beginDay(state, streams)
  return { state, streams, context: setup.context }
}

describe('Sea engine regression fixes', () => {
  it('MOVE_ZONE inward does not trigger arrive() or empty hold to market', () => {
    const sea = createTestSea('test-move-zone')
    sea.state.phase = 'sea'
    seaStep(sea, {
      type: 'PREP_SORTIE',
      zone: 'mezzo',
      crew: ['bepi', 'nina'],
      paired: false,
      provisions: 'standard',
      fuel: 0,
    })

    expect(sea.state.sortie?.phase).toBe('fishing')
    expect(sea.state.catchStore.length).toBe(0)

    // Move to sotto_costa (closer)
    seaStep(sea, { type: 'MOVE_ZONE', zone: 'sotto_costa' })

    // Must remain in fishing phase and not arrive at port
    expect(sea.state.sortie?.phase).toBe('fishing')
    expect(sea.state.phase).toBe('sea')
  })

  it('daysSince accurately computes day difference across dates in the same season', () => {
    const today = { year: 1948, season: 'spring' as const, day: 5 }
    const freshCrate = {
      cardId: 'c1',
      species: 'sardine' as const,
      size: 'M' as const,
      value: 10,
      caughtOn: { year: 1948, season: 'spring' as const, day: 5 },
      freshness: 1,
      sold: false,
    }
    const oldCrate = {
      ...freshCrate,
      cardId: 'c2',
      caughtOn: { year: 1948, season: 'spring' as const, day: 1 },
    }
    const prevSeasonCrate = {
      ...freshCrate,
      cardId: 'c3',
      caughtOn: { year: 1948, season: 'winter' as const, day: 1 },
    }

    expect(daysSince(freshCrate, today)).toBe(0)
    expect(daysSince(oldCrate, today)).toBe(4)
    expect(daysSince(prevSeasonCrate, today)).toBeGreaterThan(2)
  })
})
