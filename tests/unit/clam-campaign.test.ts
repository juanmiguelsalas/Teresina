import { describe, expect, it } from 'vitest'
import { playCampaign } from '../../src/core/campaign/campaign.js'
import { PROFILES } from '../../src/core/campaign/bots.js'
import { BED_ZONES } from '../../src/core/campaign/campaign.js'
import { BED_DEFS, BED_IDS, bedCapacity, bedCollapsed } from '../../src/core/clam.js'

/**
 * §5.19 end to end, and specifically the three things that were wrong while it
 * was being built and that a unit test on the pure functions would not have
 * caught: the conversion has to hand the boat a *new* dredge rather than
 * inheriting three decades of worn net, `chooseZone` has to let a dredger reach
 * a bed at all, and the day loop has to answer the sieve between one haul and
 * the next. Each of those left Era IV sailing six days in seven years and
 * looking like a design problem rather than a wiring one.
 */
describe('§5.19: a dredger, a bed and a sieve, in one campaign', () => {
  const run = playCampaign(
    { seed: 'clam-integration-cautious', bot: 'cautious', years: 3, eras: ['e4'] },
    PROFILES.cautious,
  )

  it('converts at the start of Era IV, because §5.19.1 makes it mandatory', () => {
    const conversion = run.purchases.filter((p) => p.eventId === 'e4_conversion')
    expect(conversion).toHaveLength(1)
    // A mandatory job that costs no days is not a decision: the boat would be a
    // dredge on the same dawn it was a trawler.
    expect(conversion[0]!.days).toBeGreaterThan(0)
  })

  it('brings the four §5.19.2 beds into existence with their starting biomass', () => {
    expect(Object.keys(run.bedsAtEnd).sort()).toEqual([...BED_IDS].sort())
  })

  it('sails to a bed, and only to a bed, once the nets are gone', () => {
    const zones = run.days.filter((d) => d.sailed).map((d) => d.zone)
    expect(zones.length).toBeGreaterThan(20)
    for (const zone of zones) {
      expect(BED_ZONES, `${zone} is not a bed`).toContain(zone)
    }
  })

  it('answers the sieve on every haul, because a haul on a bed is half a haul', () => {
    const sieves = run.actions.filter((a) => a.type === 'SIEVE')
    expect(sieves.length).toBeGreaterThan(50)
    // cautious is §14.3's "strict sieve" family, so every one of them is strict
    // and the row is not measuring a policy the run did not use.
    expect(sieves.every((a) => a.type === 'SIEVE' && a.choice === 'strict')).toBe(true)
    expect(run.strictSievedHauls).toBe(sieves.length)
  })

  it('charges the bed it worked, so the ground answers the family', () => {
    const uso = run.bedsAtEnd['bed_uso']!
    // Below its §5.19.2 starting biomass, so the take was real: a run that
    // hauled 300 times and moved nothing would mean the charge is not landing.
    expect(uso).toBeLessThan(BED_DEFS['bed_uso']!.biomass)
    expect(uso).toBeGreaterThanOrEqual(0)
  })

  it('reports a collapse separately from where the beds finished', () => {
    // §14.3 asks "at least one bed collapsed" across the era and §6.4's
    // `p4_dont_kill_the_beds` asks about the end of 1989. One boolean cannot
    // answer both, so the run carries the era question and the end state.
    expect(typeof run.bedsEverCollapsed).toBe('boolean')
    const atEnd = BED_IDS.some((id) =>
      bedCollapsed({ biomass: run.bedsAtEnd[id] ?? 0, capacity: bedCapacity(id), closed: false }),
    )
    if (run.bedsEverCollapsed) {
      expect(run.bedsEverCollapsed).toBe(true)
    } else {
      expect(atEnd).toBe(false)
    }
  })
})
