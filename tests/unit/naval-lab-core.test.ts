/**
 * The Naval Lab's numbers, checked against the core that owns them.
 *
 * The screen this drives used to run a hydrodynamic simulator on constants it
 * wrote itself — knots, degrees, a 40-knot scale, a 28/92/40% trawl efficiency,
 * a 32/55/110/160-crate hold. The sea loop reads none of those, and its own
 * answer for the same questions is in blocks, cards, damage and coins. These
 * tests hold the lab to the core's answer, and to the core's *sources*: a
 * figure that stops moving when the rule behind it moves is the failure this
 * guards, so most of what follows changes an input and asserts the change the
 * rule dictates.
 */
import { describe, expect, it } from 'vitest'
import {
  BLOCKS_PER_DAY,
  MIN_FISHING_BLOCKS,
  PAIR_SHARED_HOLD,
  RETURN_RESERVE_BLOCKS,
  SCAR_THRESHOLD,
  STORM_TENSION,
  TRAVEL,
  canSail,
  holdCapacity as balanceHoldCapacity,
  hullPenalty,
  sailPenaltyPer,
} from '../../src/core/balance.js'
import { Rng } from '../../src/core/rng.js'
import {
  ZONES,
  baseValue,
  buildCatchDeck,
  drawHaul,
  haulDrawCount,
  zoneHealth,
} from '../../src/core/sea/catch.js'
import {
  fleetOutRatio,
  riskThresholds,
  signalFor,
  trueTopTension,
  weatherQuality,
} from '../../src/core/sea/fleet.js'
import { cardOf, stormDamage, travelCost } from '../../src/core/sea/weather.js'
import { WIND_CHOICES, labReadout, sailLegPenalty, type LabInput } from '../../src/ui/navalLab.js'

const BANKS = { coastal: 85, pelagic: 80, offshore: 85, shellfish: 0 }

const base = (over: Partial<LabInput> = {}): LabInput => ({
  era: 'e1',
  season: 'spring',
  zone: 'sotto_costa',
  cardId: 'bora_2',
  prevailing: { direction: 'bora', strength: 2 },
  tension: 0,
  engine: false,
  paired: false,
  gear: 90,
  hull: 100,
  sails: 100,
  banks: BANKS,
  ...over,
})

describe('the lab reads the travel table, not a speed of its own', () => {
  it('reports the blocks a unit costs in each direction', () => {
    const readout = labReadout(base())

    // §5.3.3: bora is dear outbound and cheap home.
    expect(readout.travel.out).toBe(TRAVEL.out.bora)
    expect(readout.travel.back).toBe(TRAVEL.back.bora)
    expect(readout.travel.outProgress).toBe(1)
  })

  it('charges strength 3 one more block, the rule the engine does not lift', () => {
    const strong = labReadout(
      base({ cardId: 'bora_3', prevailing: { direction: 'bora', strength: 3 } }),
    )

    expect(strong.travel.out).toBe(TRAVEL.out.bora + 1)
    // §5.3.3's last row lifts the worn-sail surcharge and the calm stall, not
    // the strength penalty.
    const withEngine = labReadout(
      base({ cardId: 'bora_3', prevailing: { direction: 'bora', strength: 3 }, engine: true }),
    )
    expect(withEngine.travel.out).toBe(TRAVEL.out.bora + 1)
  })

  it('spends the block and makes no ground in calm under sail, and moves under engine', () => {
    const becalmed = labReadout(base({ cardId: 'bonaccia' }))
    expect(becalmed.travel.outProgress).toBe(0)
    expect(becalmed.travel.out).toBe(1)

    const motorised = labReadout(base({ cardId: 'bonaccia', engine: true }))
    expect(motorised.travel.outProgress).toBe(1)
  })

  it('charges worn sails per leg, and only under sail', () => {
    const worn = labReadout(base({ zone: 'largo', sails: 30 }))

    expect(worn.travel.sailing).toBe(canSail(30))
    expect(worn.travel.sailPenaltyPer).toBe(sailPenaltyPer(30))
    expect(worn.travel.legPenalty).toBe(sailLegPenalty(30, ZONES.largo.distance))
    // A leg of three units with sails below 40 costs three extra blocks on top
    // of §5.3.3's table rate for each of them.
    expect(worn.crossing.out).toBe(3 * TRAVEL.out.bora + sailLegPenalty(30, 3))

    const withEngine = labReadout(base({ zone: 'largo', sails: 30, engine: true }))
    expect(withEngine.travel.legPenalty).toBe(0)
    expect(withEngine.crossing.out).toBe(3 * TRAVEL.out.bora)
  })

  it('matches travelCost for the whole crossing, surcharge included', () => {
    const input = base({ zone: 'mezzo', sails: 55, gear: 90 })
    const readout = labReadout(input)
    const card = cardOf(input.cardId)
    const wind = { direction: card.wind!, strength: card.strength! }
    const opts = { engine: false, sailing: true, sailPenaltyBlocks: 0 }
    const distance = ZONES.mezzo.distance
    const surcharge = sailLegPenalty(55, distance)

    const out = distance * travelCost(wind, 'out', opts).blocks + surcharge
    const back = distance * travelCost(wind, 'back', opts).blocks + surcharge

    expect(readout.crossing.out).toBe(out)
    expect(readout.crossing.back).toBe(back)
    expect(readout.crossing.blocks).toBe(out + back)
    expect(readout.crossing.fishingBlocks).toBe(BLOCKS_PER_DAY - readout.crossing.blocks)
    expect(readout.crossing.reserve).toBe(RETURN_RESERVE_BLOCKS)
    expect(readout.crossing.stalled).toBe(false)
  })

  it('stalls the whole crossing when a card leaves the boat becalmed under sail', () => {
    const becalmed = labReadout(base({ cardId: 'bonaccia', zone: 'mezzo' }))

    expect(becalmed.crossing.stalled).toBe(true)
    expect(becalmed.crossing.fishingBlocks).toBe(0)
    expect(becalmed.crossing.fits).toBe(false)

    // The engine lifts the calm and the crossing is a crossing again.
    const motorised = labReadout(base({ cardId: 'bonaccia', zone: 'mezzo', engine: true }))
    expect(motorised.crossing.stalled).toBe(false)
    expect(motorised.crossing.fits).toBe(true)
  })

  it('says when the crossing leaves too little of the day to be worth making', () => {
    // §5.3.3 against §5.1: three units each way in a bora outbound and home
    // costs more of the eight-block day than a day has to fish with.
    const far = labReadout(
      base({ zone: 'largo', cardId: 'bora_3', prevailing: { direction: 'bora', strength: 3 } }),
    )
    expect(far.crossing.fishingBlocks).toBeLessThan(MIN_FISHING_BLOCKS)
    expect(far.crossing.fits).toBe(false)

    const close = labReadout(base({ zone: 'sotto_costa' }))
    expect(close.crossing.fits).toBe(true)
    expect(close.crossing.fishingBlocks).toBeGreaterThanOrEqual(MIN_FISHING_BLOCKS)
  })
})

describe('the lab reads the catch rules, not a trawl percentage', () => {
  it('counts the cards a haul brings up through the loop’s own function', () => {
    const readout = labReadout(base())
    const expected = haulDrawCount({ zone: 'sotto_costa', gear: 90, paired: false, fogPenalty: 0 })

    expect(readout.haul.cards).toBe(expected)
    expect(readout.haul.cards).toBe(ZONES.sotto_costa.drawPerHaul)
  })

  it('takes the fog card off the next haul, as the fog card says it does', () => {
    const foggy = labReadout(base({ cardId: 'fog' }))

    expect(foggy.card.fogPenalty).toBe(1)
    expect(foggy.haul.cards).toBe(ZONES.sotto_costa.drawPerHaul - 1)
  })

  it('takes the tired gear off the haul and refuses one at zero', () => {
    expect(labReadout(base({ gear: 50 })).haul.cards).toBe(ZONES.sotto_costa.drawPerHaul - 1)
    expect(labReadout(base({ gear: 30 })).haul.cards).toBe(ZONES.sotto_costa.drawPerHaul - 2)

    const broken = labReadout(base({ gear: 0 }))
    expect(broken.haul.haulable).toBe(false)
    expect(broken.coins.perHaul).toBe(0)
  })

  it('adds the pair bonus and works the pair’s shared hold', () => {
    const paired = labReadout(base({ paired: true, gear: 90 }))

    expect(paired.haul.cards).toBe(
      haulDrawCount({ zone: 'sotto_costa', gear: 90, paired: true, fogPenalty: 0 }),
    )
    expect(paired.haul.hold).toBe(PAIR_SHARED_HOLD)
  })

  it('reads the hold from the era and the hull, not from a screen constant', () => {
    for (const era of ['e1', 'e2', 'e3', 'e4'] as const) {
      const readout = labReadout(base({ era, hull: 100 }))
      expect(readout.haul.hold, era).toBe(balanceHoldCapacity(era, false))
      expect(readout.haul.holdAfterHull, era).toBe(
        balanceHoldCapacity(era, false) - hullPenalty(100).hold,
      )
    }

    const tired = labReadout(base({ hull: 30 }))
    expect(tired.haul.holdAfterHull).toBe(balanceHoldCapacity('e1', false) - hullPenalty(30).hold)
    expect(tired.haul.holdAfterHull).toBeLessThan(tired.haul.hold)
  })

  it('values a haul by drawing from the real deck, and says how it moved', () => {
    // The same configuration always reports the same figure: the seed is fixed.
    const first = labReadout(base())
    const second = labReadout(base())
    expect(first.coins.perHaul).toBe(second.coins.perHaul)
    expect(first.coins.perHaul).toBeGreaterThan(0)

    // Far water carries heavier species (§5.4.2's distance weight), so it pays
    // more — the gradient the screen's flat percentages hid.
    const far = labReadout(base({ zone: 'largo' }))
    expect(far.coins.perHaul).toBeGreaterThan(first.coins.perHaul)

    // ...and a fished-out ground pays less, because the deck is built from the
    // bank health the state carries.
    const poor = labReadout(base({ banks: { coastal: 5, pelagic: 5, offshore: 5, shellfish: 0 } }))
    expect(poor.coins.perHaul).toBeLessThan(first.coins.perHaul)
  })

  it('measures the average over real draws of the real deck, take for take', () => {
    const samples = 40
    const input = base({ samples, zone: 'mezzo' })
    const readout = labReadout(input)

    // The same measurement, rebuilt here from the core's own functions.
    const deck = buildCatchDeck({ zone: 'mezzo', season: 'spring', era: 'e1', banks: BANKS })
    const rng = Rng.fromSeed('naval-lab', 'mezzo', 'bora_2', 'spring', 'e1', samples)
    const count = haulDrawCount({ zone: 'mezzo', gear: 90, paired: false, fogPenalty: 0 })
    const lowHealth = zoneHealth(BANKS, ZONES.mezzo.banks) < 40

    let coins = 0
    for (let i = 0; i < samples; i++) {
      const draw = drawHaul(deck, rng, {
        count,
        era: 'e1',
        banks: BANKS,
        lowHealth,
        gearCondition: 90,
      })
      for (const card of draw.cards) {
        if (card.kind === 'fish') coins += baseValue(card.id, card.size, 'spring')
      }
    }

    expect(readout.coins.perHaul).toBeCloseTo(coins / samples, 10)
  })
})

describe('the lab reads the storm rules, not a safety percentage', () => {
  it('reports the damage the profile gives the prevailing wind', () => {
    const readout = labReadout(
      base({ cardId: 'bora_3', prevailing: { direction: 'bora', strength: 3 } }),
    )
    const reference = stormDamage({
      wind: { direction: 'bora', strength: 3 },
      lighten: false,
      escort: false,
      duringHaul: false,
    })

    expect(readout.storm.total).toBe(reference.total)
    expect(readout.storm.byComponent).toEqual(reference.byComponent)
    expect(readout.storm.total).toBe(10 + 5 * 3)
  })

  it('scars a component that takes the §5.7.5 threshold in one storm', () => {
    const bora = labReadout(
      base({ cardId: 'bora_3', prevailing: { direction: 'bora', strength: 3 } }),
    )
    // The bora profile sends 30% of 25 to the rigging, which is over the scar
    // threshold on its own, so the storm leaves two marks, not one.
    expect(bora.storm.byComponent.rigging).toBe(7.5)
    expect(bora.storm.byComponent.rigging).toBeGreaterThanOrEqual(SCAR_THRESHOLD)
    expect(bora.storm.scars).toBe(true)

    // A calm is 10 of damage, and its heaviest share — 40% to the hull — is
    // four, under the threshold, so nothing keeps a mark.
    const mild = labReadout(base({ cardId: 'bonaccia' }))
    expect(mild.storm.total).toBe(10)
    expect(mild.storm.byComponent.hull).toBe(4)
    expect(Math.max(...Object.values(mild.storm.byComponent).map((v) => v ?? 0))).toBeLessThan(
      SCAR_THRESHOLD,
    )
    expect(mild.storm.scars).toBe(false)
  })

  it('storms at the tension the rules name, and sinks a battered hull on the second', () => {
    expect(labReadout(base()).card.storms).toBe(false)
    expect(labReadout(base()).storm.threshold).toBe(STORM_TENSION)

    // §5.2.4: a squall storms at 6, so 2 of carried tension plus its 4 is one.
    const squall = labReadout(base({ cardId: 'squall', tension: 2 }))
    expect(squall.card.tension).toBe(6)
    expect(squall.card.squall).toBe(true)
    expect(squall.card.storms).toBe(true)

    const storm = labReadout(
      base({ cardId: 'bora_3', prevailing: { direction: 'bora', strength: 3 }, tension: 6 }),
    )
    expect(storm.card.tension).toBe(10)
    expect(storm.card.storms).toBe(true)

    expect(labReadout(base({ hull: 90 })).storm.secondStormSinks).toBe(false)
    expect(labReadout(base({ hull: 10 })).storm.secondStormSinks).toBe(true)
  })
})

describe('the lab reads the fleet’s read, and its own wind list', () => {
  it('reports the fleet’s signal for a day whose top card is this one', () => {
    const readout = labReadout(base({ era: 'e3' }))
    const t3 = trueTopTension(['bora_2'])
    const ratio = fleetOutRatio('e3', t3)

    expect(readout.fleet.ratio).toBe(ratio)
    expect(readout.fleet.signal).toEqual(signalFor(ratio))
    expect(readout.fleet.quality).toBe(weatherQuality(['bora_2']))
    expect(readout.fleet.thresholds).toEqual(riskThresholds('e3'))
  })

  it('offers the five winds the travel table is written for', () => {
    expect([...WIND_CHOICES].sort()).toEqual(Object.keys(TRAVEL.out).sort())
  })
})
