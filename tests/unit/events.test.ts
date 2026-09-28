/**
 * The event engine of §5.15, and the Era I table that feeds it.
 *
 * The engine implements no number: every effect is the guide's own line, and
 * the tests below pin the machinery to the table rather than to a picture of
 * it. What is worth asserting is the part a transcription error would break —
 * real-date festivals landing in the season the guide puts them in, a
 * season-scoped trigger firing once per occurrence and not every day, the
 * 30% draw taking only land days, and a choice the family cannot pay for
 * still having happened.
 */
import { describe, expect, it } from 'vitest'
import {
  ERA1_EVENTS,
  RANDOM_EVENT_CHANCE,
  applyChoice,
  eligibleEvents,
  eventConditionMet,
  pickChoice,
  randomLandEvents,
} from '../../src/core/events/engine.js'
import { createCampaignState } from '../../src/core/campaign/campaign.js'
import type { GameEvent } from '../../src/core/events/engine.js'
import type { GameState } from '../../src/core/types.js'

function state(): GameState {
  return createCampaignState({ seed: 'event-test', bot: 'cautious', years: 3 })
}

const byId = (id: string): GameEvent => {
  const e = ERA1_EVENTS.find((x) => x.id === id)
  if (!e) throw new Error(`table is missing ${id}`)
  return e
}

describe('§5.15: the table is data, and the engine reads it', () => {
  it("carries the writers §5.14 declared, at the guide's own numbers", () => {
    const fair = byId('e1_sant_apollonia')
    const go = fair.choices.find((c) => c.id === 'go_to_the_fair')!
    expect(go.effects).toContainEqual({ kind: 'rep', faction: 'village', delta: 5 })
    expect(go.effects).toContainEqual({ kind: 'morale', delta: 10 })
    expect(go.cost).toEqual({ cash: 5 })
    const papers = byId('e1_capitaneria_papers')
    expect(papers.choices.find((c) => c.id === 'pay_the_registration')!.effects).toContainEqual({
      kind: 'rep',
      faction: 'capitaneria',
      delta: 10,
    })
    expect(papers.choices.find((c) => c.id === 'delay')!.effects).toContainEqual({
      kind: 'flag',
      key: 'capitaneriaPapersDelayed',
      value: true,
    })
    expect(RANDOM_EVENT_CHANCE).toBe(0.3)
  })

  it('puts 9 February in winter, where the guide plays the fair', () => {
    const fair = byId('e1_sant_apollonia')
    expect(fair.trigger.date?.month).toBe(2)
    expect(fair.trigger.date?.dayOfMonth).toBe(9)
    // A summer day cannot match the fair, whatever the day number, and the
    // campaign's winter is 4 days: Dec(1) / Jan(2) / Feb(3–4), so 9 February
    // is winter's last month — the last month absorbs the remainder, or a
    // 4-day winter would leave its last day in no month at all.
    const s = state()
    s.date = { year: 1948, season: 'summer', day: 1 }
    expect(eligibleEvents(s, 'land')).not.toContainEqual(expect.objectContaining({ id: fair.id }))
    s.date = { year: 1948, season: 'winter', day: 2 }
    expect(eligibleEvents(s, 'land')).not.toContainEqual(expect.objectContaining({ id: fair.id }))
    s.date = { year: 1948, season: 'winter', day: 4 }
    expect(eligibleEvents(s, 'land')).toContainEqual(expect.objectContaining({ id: fair.id }))
  })

  it('fires a season-scoped event once per occurrence, not once per day', () => {
    // e1_signori rents the house in summer; the first draft fired it every
    // day of the season and the family collected 40 coins thirty-six times.
    const s = state()
    s.date = { year: 1948, season: 'summer', day: 1 }
    const signori = byId('e1_signori')
    expect(eligibleEvents(s, 'land')).toContainEqual(expect.objectContaining({ id: 'e1_signori' }))
    applyChoice(s, signori, pickChoice(signori, s), [])
    expect(s.cash).toBeGreaterThan(0)
    const rented = s.cash
    s.date = { year: 1948, season: 'summer', day: 2 }
    expect(eligibleEvents(s, 'land')).not.toContainEqual(
      expect.objectContaining({ id: 'e1_signori' }),
    )
    // ...and again the next chapter-summer, which is what the table means.
    s.date = { year: 1952, season: 'summer', day: 1 }
    expect(eligibleEvents(s, 'land')).toContainEqual(expect.objectContaining({ id: 'e1_signori' }))
    void rented
  })

  it('draws only when the roll passes, and remembers an unaffordable day', () => {
    const s = state()
    // The papers are summer-scoped (§9.4: "Random, summer"), so the draw is
    // read on a summer land day; on any other season the pool is empty.
    s.date = { year: 1948, season: 'summer', day: 1 }
    let pass = true
    const rng = { chance: (p: number) => p === 0.3 && pass }
    expect(randomLandEvents(s, rng)).toHaveLength(1)
    pass = false
    expect(randomLandEvents(s, rng)).toHaveLength(0)
    pass = true
    // The papers fire on the draw, the family cannot pay the 8, and the day
    // still counts as happened: the occurrence is remembered either way.
    s.cash = 0
    const [papers] = randomLandEvents(s, rng)
    expect(papers?.id).toBe('e1_capitaneria_papers')
    applyChoice(
      s,
      papers!,
      pickChoice(papers!, s, (c) => c.id === 'pay_the_registration'),
      [],
    )
    expect(s.cash).toBe(0)
    const fired = s.flags.eventsFired as Record<string, number>
    expect(fired['e1_capitaneria_papers:1948:summer']).toBe(1)
  })

  it('rejects a condition the engine cannot read', () => {
    expect(() => eventConditionMet({ nonsense: true }, state())).toThrow(/unreadable/)
  })
})
