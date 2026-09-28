/**
 * §5.14, §5.5.3 and §5.9.3: the fleet's opinion of one boat.
 *
 * The number used to be a constant wearing a number's clothes. §5.12.3 step 7
 * drifted every faction 2 points toward 50 and no other writer existed, so the
 * fleet sat at exactly 50.00 in every run of every bot, and two rules hung off
 * that number doing nothing at all: §5.5.3's practice needed 70 and §6.2's
 * cap needed the number to climb toward 60. Both were wired, counted and
 * unreachable.
 *
 * The guide is the awkward part. §5.14 tabulates the thresholds and the effects
 * and never says what *produces* a gain; §5.9.3 then says recognition
 * multiplies "fleet reputation gains", which implies gains exist. So the gain
 * here is built from the two connections the guide does draw — an escort of
 * §5.2.4.3 and the release share of §5.5.3 — and the tests below are mostly
 * about the properties that make those numbers mean something rather than
 * about the exact coefficients, which live in balance.json and are measured in
 * BALANCE_LOG.md.
 */
import { describe, expect, it } from 'vitest'
import { ERA2, REPUTATION, RECOGNITION } from '../../src/core/balance.js'
import { createCampaignState } from '../../src/core/campaign/campaign.js'
import { applyFleetStanding, fleetGainMultiplier, settleSeason } from '../../src/core/economy.js'
import { escortChance } from '../../src/core/sea/fleet.js'
import { capFleetReputation } from '../../src/core/campaign/handover.js'
import type { GameState } from '../../src/core/types.js'

function state(): GameState {
  return createCampaignState({ seed: 'rep-test', bot: 'cautious', years: 3 })
}

/** Set the season's fleet tally the way a season of sailing would. */
function season(
  s: GameState,
  over: Partial<{
    escorts: number
    nights: number
    strandings: number
    sinkings: number
    shared: boolean
  }> = {},
): GameState {
  s.flags.fleetEscorts = over.escorts ?? 0
  s.flags.fleetNightsAtSea = over.nights ?? 0
  s.flags.fleetStrandings = over.strandings ?? 0
  s.flags.fleetSinkings = over.sinkings ?? 0
  s.flags.fleetSharedThisSeason = over.shared ?? false
  return s
}

describe('§5.9.3: recognition is what makes a gain worth having', () => {
  it('multiplies a gain by half, plus recognition over two hundred', () => {
    const s = state()
    s.recognition = 0
    expect(fleetGainMultiplier(s)).toBeCloseTo(REPUTATION.gainMultiplier.base, 5)
    s.recognition = 200
    expect(fleetGainMultiplier(s)).toBeCloseTo(REPUTATION.gainMultiplier.base + 1, 5)
  })

  it('never multiplies a gain below the floor, and never below a half', () => {
    const s = state()
    s.recognition = 0
    expect(fleetGainMultiplier(s)).toBeGreaterThanOrEqual(REPUTATION.gainMultiplier.min)
    // Recognition cannot be negative in play, and a negative one must not turn
    // the fleet's opinion into a penalty.
    s.recognition = -50
    expect(fleetGainMultiplier(s)).toBeGreaterThanOrEqual(REPUTATION.gainMultiplier.min)
  })

  it("adds §5.9.4's fifth for the Assunta's vane", () => {
    const s = state()
    const before = fleetGainMultiplier(s)
    s.knowledge.owner = [...s.knowledge.owner, 'assunta_penelo']
    expect(fleetGainMultiplier(s)).toBeCloseTo(before + REPUTATION.gainMultiplier.assuntaPenelo, 5)
  })
})

describe('§5.14: a season is judged on conduct, and a year is not', () => {
  it('pays for the behaviour §5.5.3 names, not for the bonus it gates', () => {
    // The trap: §5.5.3's gate is "reputation >= 70 AND the release share", and
    // a reputation that can only be earned by passing the gate can only fall.
    // 70 would have been unreachable by construction, and so would §6.2's
    // promise of lifting a cap that needs the number to rise.
    const s = season(state(), { shared: true })
    const standing = applyFleetStanding(s)
    expect(standing.delta).toBeGreaterThan(0)
    expect(s.reputation.fleet).toBeGreaterThan(50)
  })

  it('pays an escort, and caps what a fleet of escorts can be worth', () => {
    const one = applyFleetStanding(season(state(), { escorts: 1 }))
    const many = applyFleetStanding(season(state(), { escorts: 9 }))
    expect(many.delta).toBeGreaterThan(one.delta)
    const ceiling = Math.round(REPUTATION.escortGainMax * fleetGainMultiplier(state()))
    expect(many.delta).toBeLessThanOrEqual(ceiling)
  })

  it("caps the whole season's loss, not only each of its terms", () => {
    // A boat that strands four days has already paid for it four times over in
    // the simulation. §5.14 is an opinion, not a second invoice.
    const s = season(state(), { nights: 6, strandings: 4, sinkings: 2 })
    const standing = applyFleetStanding(s)
    expect(standing.delta).toBe(-REPUTATION.lossMax)
  })

  it('does not soften a loss for a boat that is well known', () => {
    // §5.9.3 says "gains". A rule that made being caught out at night hurt
    // less the more famous you were would be a rule about fame, not trust.
    const unknown = state()
    const famous = state()
    famous.recognition = 100
    const a = applyFleetStanding(season(unknown, { nights: 2 })).delta
    const b = applyFleetStanding(season(famous, { nights: 2 })).delta
    expect(b).toBe(a)
  })

  it('spends the season tally, so a settlement cannot count it twice', () => {
    const s = season(state(), { escorts: 2, shared: true })
    const first = applyFleetStanding(s).delta
    expect(first).toBeGreaterThan(0)
    for (const key of ['fleetEscorts', 'fleetSharedThisSeason']) {
      expect(s.flags[key]).toBeUndefined()
    }
    // A second settlement with nothing tallied is a season the fleet had no
    // opinion about, and it drifts rather than repeating last season's verdict.
    expect(applyFleetStanding(s).delta).toBe(0)
  })

  it('stays inside the 0-100 of §5.14', () => {
    const low = state()
    low.reputation.fleet = 3
    season(low, { nights: 5, strandings: 3, sinkings: 2 })
    applyFleetStanding(low)
    expect(low.reputation.fleet).toBeGreaterThanOrEqual(REPUTATION.bounds.min)

    const high = state()
    high.reputation.fleet = 97
    season(high, { escorts: 8, shared: true })
    applyFleetStanding(high)
    expect(high.reputation.fleet).toBeLessThanOrEqual(REPUTATION.bounds.max)
  })
})

describe('§5.12.3 step 7: the drift is a restoring force, not a tax', () => {
  it('pulls a season above 50 back down and a season below 50 back up', () => {
    // This is the property that shapes the whole system, and it is the one that
    // made the first attempt look broken: every bot measured 50.0 and it was
    // not a bug, it was §5.12.3 working. A number that always returns to 50
    // needs a sustained verdict of at least +2 a season to travel at all.
    const above = state()
    above.reputation.fleet = 60
    settleSeason(above, { season: 'winter', year: 1948 })
    expect(above.reputation.fleet).toBeLessThan(60)

    const below = state()
    below.reputation.fleet = 40
    settleSeason(below, { season: 'winter', year: 1948 })
    expect(below.reputation.fleet).toBeGreaterThan(40)
  })

  it('reports what the season did, because §4.2.4 asks the summary to', () => {
    const s = season(state(), { escorts: 1, shared: true })
    const report = settleSeason(s, { season: 'summer', year: 1948 })
    expect(report.fleet).toBeDefined()
    expect(report.fleetRepAfter).toBe(s.reputation.fleet)
  })

  it("decays recognition by §5.9.3's season row", () => {
    const s = state()
    const before = s.recognition
    settleSeason(s, { season: 'autumn', year: 1948 })
    expect(s.recognition).toBe(before - RECOGNITION.seasonDecay)
    // …and not below nothing, however many winters in a row.
    s.recognition = 1
    settleSeason(s, { season: 'winter', year: 1949 })
    expect(s.recognition).toBe(0)
  })
})

describe('§5.14: a distrusted fleet does not sail with you', () => {
  it('sends no escort at or below the floor, however well known the boat is', () => {
    const shipyard = { ratio: 1, recognition: 100, paired: false }
    expect(escortChance({ ...shipyard, fleetRep: REPUTATION.distrustedFloor })).toBe(0)
    expect(escortChance({ ...shipyard, fleetRep: 0 })).toBe(0)
    // One point above the floor and the curve is back, which is the difference
    // between a rule and a wall.
    expect(escortChance({ ...shipyard, fleetRep: REPUTATION.distrustedFloor + 1 })).toBeGreaterThan(
      0,
    )
  })

  it('still sails with a partner, because §5.10 is not the fleet', () => {
    expect(
      escortChance({
        ratio: 0,
        fleetRep: 0,
        recognition: 0,
        paired: true,
      }),
    ).toBe(1)
  })

  it('rises with the opinion the fleet has, which is the point of the number', () => {
    const base = { ratio: 0.5, recognition: 0, paired: false }
    expect(escortChance({ ...base, fleetRep: 70 })).toBeGreaterThan(
      escortChance({ ...base, fleetRep: 40 }),
    )
  })
})

describe('§6.2: the cap has something to cap', () => {
  it('bites only when the number has climbed to it, and lifts on the third', () => {
    // The promise `p2_respect` was unreachable while the number sat at 50.00 in
    // every run, and the whole of `capFleetReputation` was a branch that could
    // not be taken. It is taken now, and the three-season count is §6.2's.
    const s = state()
    s.flags.fleetPrejudice = true
    s.reputation.fleet = 50
    capFleetReputation(s)
    expect(s.flags.fleetPrejudice).toBe(true)

    s.reputation.fleet = 80
    for (let i = 0; i < 2; i++) capFleetReputation(s)
    expect(s.reputation.fleet).toBe(60)
    expect(s.flags.fleetPrejudice).toBe(true)
    capFleetReputation(s)
    expect(s.flags.fleetPrejudice).toBeUndefined()
    expect(s.promises[ERA2.prejudice.promise]).toBe('kept')
  })
})
