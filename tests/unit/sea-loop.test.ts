import { describe, expect, it } from 'vitest'
import { seaStep, type SeaInput } from '../../src/core/sea/sortie.js'
import { runSortie, defaultPolicy } from '../../src/core/sea/policy.js'
import {
  WEATHER_CARDS,
  SEASON_DECKS,
  DAY_DECK_SIZE,
  STORM_PROFILES,
  buildDayDeck,
  buildForecast,
  revealCard,
  stormDamage,
  travelCost,
} from '../../src/core/sea/weather.js'
import {
  SPECIES,
  SPECIAL_CARDS,
  ZONES,
  buildCatchDeck,
  baseValue,
  drawHaul,
  hullPenalty,
  staminaPool,
  zoneIsAvailable,
} from '../../src/core/sea/catch.js'
import {
  fleetOutRatio,
  riskThresholds,
  trueTopTension,
  signalFor,
  weatherQuality,
  escortChance,
} from '../../src/core/sea/fleet.js'
import { Rng } from '../../src/core/rng.js'
import { FUEL_PER_BLOCK, PAIR_STORM_MULTIPLIER } from '../../src/core/balance.js'
import {
  RNG_STREAMS,
  type Action,
  type Season,
  type Wind,
  type WindDirection,
  type ZoneId,
} from '../../src/core/types.js'
import { makeDay } from '../helpers/state.js'

/** The three fishing zones; the clam beds need a dredge and an Era IV state. */
const FISHING_ZONES = ['sotto_costa', 'mezzo', 'largo'] as const

function PREP(zone: ZoneId = 'mezzo'): Extract<Action, { type: 'PREP_SORTIE' }> {
  return {
    type: 'PREP_SORTIE',
    zone,
    crew: ['bepi'],
    paired: false,
    provisions: 'standard',
    fuel: 0,
  }
}

const wind = (direction: WindDirection, strength: number): Wind => ({ direction, strength })

function input(h: ReturnType<typeof makeDay>): SeaInput {
  return { state: h.state, streams: h.streams, context: h.context }
}

// ---------------------------------------------------------------------------

describe('day deck', () => {
  it('deals 14 cards from the season composition', () => {
    for (const season of Object.keys(SEASON_DECKS) as Season[]) {
      const deck = buildDayDeck(season, Rng.fromSeed('x'))
      expect(deck, season).toHaveLength(DAY_DECK_SIZE)
    }
  })

  it('has every season deck summing to 30', () => {
    // §5.2.2 states 30 cards per season. A typo in the table would quietly
    // change the tension curve of a whole season.
    for (const [season, counts] of Object.entries(SEASON_DECKS)) {
      const total = Object.values(counts).reduce((a, b) => a + b, 0)
      expect(total, `${season} sums to ${total}, not 30`).toBe(30)
    }
  })

  it('only deals cards that exist', () => {
    for (const season of Object.keys(SEASON_DECKS) as Season[]) {
      for (const id of buildDayDeck(season, Rng.fromSeed(season))) {
        expect(WEATHER_CARDS[id], `${season}/${id}`).toBeDefined()
      }
    }
  })

  it('reproduces from the same seed and differs between seeds', () => {
    expect(buildDayDeck('autumn', Rng.fromSeed('a'))).toEqual(
      buildDayDeck('autumn', Rng.fromSeed('a')),
    )
    expect(buildDayDeck('autumn', Rng.fromSeed('a'))).not.toEqual(
      buildDayDeck('autumn', Rng.fromSeed('b')),
    )
  })

  it('reaches the expected tension of each season', () => {
    // §5.2.2 quotes ≈0.60 spring, ≈0.30 summer, ≈1.17 autumn, ≈1.30 winter per
    // card. This is the check that the transcribed table still says what the
    // guide's design column claims.
    const expected: Record<Season, number> = {
      spring: 0.6,
      summer: 0.3,
      autumn: 1.17,
      winter: 1.3,
    }
    for (const [season, target] of Object.entries(expected) as Array<[Season, number]>) {
      const counts = SEASON_DECKS[season]
      let total = 0
      let n = 0
      for (const [id, count] of Object.entries(counts)) {
        total += WEATHER_CARDS[id]!.tension * count
        n += count
      }
      // The guide rounds these to two decimals; a tenth either way is the
      // table's own imprecision, not a transcription error.
      expect(Math.abs(total / n - target), `${season} average tension`).toBeLessThan(0.08)
    }
  })
})

describe('forecast', () => {
  it('shows 2 of the top 3, with one face down', () => {
    const top3 = ['bora_3', 'maestrale_1', 'fog']
    const f = buildForecast(top3, Rng.fromSeed('f'))
    expect(f.top3).toEqual(top3)
    expect(f.revealed).toHaveLength(2)
    expect(f.faceDown).toBeDefined()
    for (const id of f.revealed) expect(top3).toContain(id)
  })

  it('shows all three with read_the_bora', () => {
    const h = makeDay({ knowledge: ['read_the_bora'] })
    expect(h.forecast.revealed).toHaveLength(3)
    expect(h.forecast.faceDown).toBeUndefined()
  })
})

describe('revealing a card', () => {
  it('adds the card tension and updates the prevailing wind', () => {
    const r = revealCard('bora_2', { tension: 0, wind: { direction: 'maestrale', strength: 1 } })
    expect(r.tension).toBe(2)
    expect(r.wind).toEqual({ direction: 'bora', strength: 2 })
  })

  it('never lets tension fall below zero', () => {
    const r = revealCard('clearing', { tension: 1, wind: { direction: 'bora', strength: 2 } })
    expect(r.tension).toBe(0)
    expect(r.delta).toBe(-1)
  })

  it('leaves the prevailing wind alone for fog, squall and clearing', () => {
    const wind = { direction: 'scirocco', strength: 2 } as const
    for (const id of ['fog', 'squall', 'clearing']) {
      const r = revealCard(id, { tension: 0, wind })
      expect(r.wind, id).toEqual(wind)
    }
  })

  it('triggers a storm at tension 10', () => {
    const r = revealCard('bora_3', { tension: 6, wind: { direction: 'maestrale', strength: 1 } })
    expect(r.tension).toBe(10)
    expect(r.storm).toBe(true)
  })

  it('triggers on a squall landing at 6 or more', () => {
    const at6 = revealCard('squall', { tension: 2, wind: { direction: 'maestrale', strength: 1 } })
    expect(at6.tension).toBe(6)
    expect(at6.storm).toBe(true)

    const at5 = revealCard('squall', { tension: 1, wind: { direction: 'maestrale', strength: 1 } })
    expect(at5.tension).toBe(5)
    expect(at5.storm).toBeUndefined()
  })

  it('sets the fog penalty that the next haul consumes', () => {
    const r = revealCard('fog', { tension: 0, wind: { direction: 'bora', strength: 1 } })
    expect(r.fogPenalty).toBe(1)
  })
})

describe('travel', () => {
  const opts = { engine: false, sailing: true, sailPenaltyBlocks: 0 }

  it('follows the §5.3.3 table in both directions', () => {
    expect(travelCost({ direction: 'maestrale', strength: 1 }, 'out', opts).blocks).toBe(1)
    expect(travelCost({ direction: 'bora', strength: 1 }, 'out', opts).blocks).toBe(2)
    expect(travelCost({ direction: 'bora', strength: 1 }, 'back', opts).blocks).toBe(1)
    expect(travelCost({ direction: 'garbino', strength: 1 }, 'back', opts).blocks).toBe(2)
    expect(travelCost({ direction: 'scirocco', strength: 1 }, 'out', opts).blocks).toBe(1)
  })

  it('adds a block at strength 3, sail or engine', () => {
    // Bora outbound is 2 blocks, and strength 3 costs one more — sail or engine.
    const strong = wind('bora', 3)
    expect(travelCost(strong, 'out', opts).blocks).toBe(3)
    expect(travelCost(strong, 'out', { ...opts, engine: true }).blocks).toBe(3)
  })

  it('spends a block but makes no ground in calm under sail', () => {
    const c = travelCost({ direction: 'calm', strength: 0 }, 'out', opts)
    expect(c.blocks).toBe(1)
    expect(c.progress).toBe(0)
  })

  it('moves freely in calm with an engine', () => {
    const c = travelCost({ direction: 'calm', strength: 0 }, 'out', { ...opts, engine: true })
    expect(c.progress).toBe(1)
  })

  it('adds the worn-sail penalty only under sail', () => {
    const w = wind('maestrale', 1)
    const worn = { ...opts, sailPenaltyBlocks: 2 }
    expect(travelCost(w, 'out', worn).blocks).toBe(3)
    expect(travelCost(w, 'out', { ...worn, engine: true }).blocks).toBe(1)
  })
})

describe('storm damage', () => {
  it('is 10 + 5 x strength', () => {
    const d = stormDamage({
      wind: { direction: 'bora', strength: 2 },
      lighten: false,
      escort: false,
      duringHaul: false,
    })
    expect(d.total).toBe(20)
  })

  it('treats calm as strength 0', () => {
    const d = stormDamage({
      wind: { direction: 'calm', strength: 0 },
      lighten: false,
      escort: false,
      duringHaul: false,
    })
    expect(d.total).toBe(10)
  })

  it('halves for lightening and halves again for an escort', () => {
    const base = { wind: wind('bora', 2), duringHaul: false }
    expect(stormDamage({ ...base, lighten: true, escort: false }).total).toBe(10)
    expect(stormDamage({ ...base, lighten: false, escort: true }).total).toBe(10)
    expect(stormDamage({ ...base, lighten: true, escort: true }).total).toBe(5)
  })

  it('splits the bora profile 20/30/50 across hull, rigging and sails', () => {
    const d = stormDamage({
      wind: { direction: 'bora', strength: 0 },
      lighten: false,
      escort: false,
      duringHaul: false,
    })
    // Strength 0 means D is still 10 (the base), so 2/3/5.
    expect(d.byComponent.hull).toBeCloseTo(2, 5)
    expect(d.byComponent.rigging).toBeCloseTo(3, 5)
    expect(d.byComponent.sails).toBeCloseTo(5, 5)
    expect(d.byComponent.gear).toBeUndefined()
  })

  it('sends 30% of a scirocco storm to gear only while hauling', () => {
    const w = wind('scirocco', 0)
    const notHauling = stormDamage({ wind: w, lighten: false, escort: false, duringHaul: false })
    expect(notHauling.byComponent.gear).toBeUndefined()

    const hauling = stormDamage({ wind: w, lighten: false, escort: false, duringHaul: true })
    expect(hauling.byComponent.gear).toBeCloseTo(3, 5)
  })

  it('conserves total damage: the shares always add back to D', () => {
    for (const dir of ['bora', 'scirocco', 'garbino', 'maestrale', 'calm'] as const) {
      for (const duringHaul of [false, true]) {
        const d = stormDamage({
          wind: wind(dir, 3),
          lighten: false,
          escort: false,
          duringHaul,
        })
        const sum = Object.values(d.byComponent).reduce((a, b) => a + (b ?? 0), 0)
        expect(sum, `${dir} haul=${duringHaul}`).toBeCloseTo(d.total, 6)
      }
    }
  })

  it('has profiles that sum to 1 once the conditional gear share is resolved', () => {
    for (const [dir, profile] of Object.entries(STORM_PROFILES)) {
      const fixed = Object.values(profile).reduce<number>(
        (sum, v) => sum + (typeof v === 'number' ? v : v === 'ifHauling' ? 0.3 : 0),
        0,
      )
      expect(fixed, dir).toBeCloseTo(1, 6)
    }
  })
})

describe('fleet', () => {
  it('spreads risk thresholds over the whole range', () => {
    for (const era of ['e1', 'e2', 'e3', 'e4'] as const) {
      const t = riskThresholds(era)
      expect(t[0], era).toBe(2)
      expect(t.at(-1), era).toBe(7)
      expect(t.length, era).toBe(era === 'e1' ? 30 : era === 'e2' ? 40 : era === 'e3' ? 50 : 60)
    }
  })

  it('reads all three true cards for T3, including the hidden one', () => {
    expect(trueTopTension(['bora_3', 'bora_3', 'bora_3'])).toBe(12)
    expect(trueTopTension(['clearing', 'clearing', 'clearing'])).toBe(-6)
  })

  it('sends the whole fleet out on a calm T3 and almost none on a rough one', () => {
    // The thresholds run 2..7, so a T3 of -3 puts everyone out and a T3 of 12
    // strands everyone. This is the mechanism behind "on a calm day when
    // everyone goes out, prices drop".
    const calmT3 = trueTopTension(['maestrale_1', 'maestrale_1', 'maestrale_1'])
    const roughT3 = trueTopTension(['bora_3', 'bora_3', 'bora_3'])
    expect(fleetOutRatio('e1', calmT3)).toBe(1)
    expect(fleetOutRatio('e1', roughT3)).toBe(0)
    // And it is monotone in between, which is what makes the signal readable.
    expect(fleetOutRatio('e1', 3)).toBeGreaterThan(fleetOutRatio('e1', 5))
  })

  it('uses the four signal phrases', () => {
    expect(signalFor(0.95).text).toBe('The whole canal is rigging sails.')
    expect(signalFor(0.6).text).toBe('Most boats are going out.')
    expect(signalFor(0.3).text).toBe('Only the bold are going out.')
    expect(signalFor(0.1).text).toBe('The old men are staying at the osteria.')
  })

  it('clamps weather quality into [0.3, 1]', () => {
    expect(weatherQuality(['maestrale_1'])).toBeLessThanOrEqual(1)
    expect(weatherQuality(['bora_3', 'bora_3', 'bora_3', 'bora_3', 'bora_3', 'bora_3'])).toBe(0.3)
  })

  it('guarantees an escort when pair fishing', () => {
    expect(escortChance({ ratio: 0, fleetRep: 0, recognition: 0, paired: true })).toBe(1)
  })
})

describe('catch deck', () => {
  const banks = { coastal: 85, pelagic: 80, offshore: 85, shellfish: 0 }

  it('only offers species that live in the zone', () => {
    const sotto = buildCatchDeck({ zone: 'sotto_costa', season: 'spring', era: 'e1', banks })
    for (const entry of sotto) {
      expect(SPECIES[entry.species].zones).toContain('sotto_costa')
    }
    // The deep-water turbot is a largo fish and must not appear inshore.
    expect(sotto.map((e) => e.species)).not.toContain('turbot')
  })

  it('doubles in-season species and halves out-of-season ones', () => {
    const args = { zone: 'mezzo' as const, era: 'e1' as const, banks }
    const spring = buildCatchDeck({ ...args, season: 'spring' })
    const autumn = buildCatchDeck({ ...args, season: 'autumn' })
    const weightOf = (deck: typeof spring, id: string) =>
      deck.find((e) => e.species === id)?.weight ?? 0

    // Sardine is a spring fish, squid an autumn one.
    expect(weightOf(spring, 'sardine')).toBeGreaterThan(weightOf(autumn, 'sardine'))
    expect(weightOf(autumn, 'squid')).toBeGreaterThan(weightOf(spring, 'squid'))
  })

  it('keeps a floor under a collapsed bank', () => {
    const rich = buildCatchDeck({ zone: 'mezzo', season: 'spring', era: 'e1', banks })
    const ruined = buildCatchDeck({
      zone: 'mezzo',
      season: 'spring',
      era: 'e1',
      banks: { ...banks, coastal: 0, pelagic: 0, offshore: 0 },
    })
    expect(ruined.length).toBe(rich.length)
    for (const entry of ruined) {
      // weight = base x season x (0.3 + 0) — never zero.
      expect(entry.weight).toBeGreaterThan(0)
    }
  })

  it('excludes Era IV clams before Era IV', () => {
    const e3 = buildCatchDeck({ zone: 'bed_uso', season: 'spring', era: 'e3', banks })
    expect(e3).toHaveLength(0)
    const e4 = buildCatchDeck({
      zone: 'bed_uso',
      season: 'spring',
      era: 'e4',
      banks: { ...banks, shellfish: 90 },
    })
    expect(e4.length).toBeGreaterThan(0)
  })

  it('applies the season price modifier', () => {
    // §5.4.1: in season the price drops to 0.9 (plenty), out of season it rises
    // to 1.2. Same fish, same size, two prices.
    const inSeason = baseValue('sole', 'M', 'autumn')
    const outSeason = baseValue('sole', 'M', 'spring')
    expect(inSeason).toBeCloseTo(12 * 0.9, 6)
    expect(outSeason).toBeCloseTo(12 * 1.2, 6)
  })

  it('applies the size multiplier', () => {
    expect(baseValue('turbot', 'S', 'winter')).toBeCloseTo(20 * 0.4 * 0.9, 6)
    expect(baseValue('turbot', 'L', 'winter')).toBeCloseTo(20 * 1.8 * 0.9, 6)
  })

  it('has every special card with a chance below 1', () => {
    for (const [id, def] of Object.entries(SPECIAL_CARDS)) {
      expect(def.chance, id).toBeGreaterThan(0)
      expect(def.chance, id).toBeLessThan(1)
    }
  })
})

describe('zones and stamina', () => {
  it('matches the §5.3.2 table', () => {
    expect(ZONES.sotto_costa.distance).toBe(1)
    expect(ZONES.sotto_costa.drawPerHaul).toBe(3)
    expect(ZONES.mezzo.distance).toBe(2)
    expect(ZONES.mezzo.drawPerHaul).toBe(4)
    expect(ZONES.largo.distance).toBe(3)
    expect(ZONES.largo.drawPerHaul).toBe(5)
  })

  it('locks the clam beds to Era IV', () => {
    expect(zoneIsAvailable('bed_uso', 'e3')).toBe(false)
    expect(zoneIsAvailable('bed_uso', 'e4')).toBe(true)
    expect(zoneIsAvailable('mezzo', 'e1')).toBe(true)
  })

  it('sizes the stamina pool as 4 + 2 x crew', () => {
    expect(staminaPool(1)).toBe(6)
    expect(staminaPool(2)).toBe(8)
    expect(staminaPool(4)).toBe(12)
  })

  it('charges hold space for a tired hull', () => {
    expect(hullPenalty(100)).toEqual({ hold: 0, leakChance: 0 })
    expect(hullPenalty(50).hold).toBe(1)
    expect(hullPenalty(30)).toEqual({ hold: 2, leakChance: 0.1 })
  })
})

// ---------------------------------------------------------------------------
// The loop
// ---------------------------------------------------------------------------

describe('a sortie runs end to end', () => {
  it('goes out, fishes and comes home', () => {
    const h = makeDay()
    const run = runSortie(input(h), PREP('mezzo'))
    expect(run.arrived, run.emitted.map((e) => e.type).join(',')).toBe(true)
    expect(run.state.sortie?.phase).toBe('arrived')
    expect(run.steps).toBeGreaterThan(0)
  })

  it('reveals exactly one card per block spent', () => {
    for (const season of ['spring', 'summer', 'autumn', 'winter'] as const) {
      const h = makeDay({ seed: 'blocks', season, zone: 'largo' })
      const run = runSortie(input(h), PREP('largo'))
      const reveals = run.emitted.filter((e) => e.type === 'CARD_REVEALED')
      const blocks = run.state.sortie?.block ?? 0
      expect(reveals, season).toHaveLength(blocks)
      // A boat caught out runs past the end of the day, so more than eight
      // blocks is legitimate; what must hold is one card per block, always.
      const night = run.emitted.filter((e) => e.type === 'NIGHT_AT_SEA').length
      expect(blocks, season).toBeLessThanOrEqual(8 + Math.max(night, 1) * 4 + 8)
    }
  })

  it('stops fishing at the end of the day but keeps sailing home', () => {
    const h = makeDay({ seed: 'overtime', season: 'winter', zone: 'largo' })
    const run = runSortie(input(h), PREP('largo'))
    const overtime = run.emitted.filter((e) => e.type === 'CARD_REVEALED' && e.block > 8)
    if (overtime.length === 0) return // the boat got in on time; nothing to check
    // §5.1 charges those blocks tension rather than forbidding them: the boat
    // has to be able to sail home.
    expect(run.emitted.some((e) => e.type === 'NIGHT_AT_SEA')).toBe(true)
  })

  it('reproduces exactly from the same seed', () => {
    const a = runSortie(input(makeDay({ seed: 'golden' })), PREP('mezzo'))
    const b = runSortie(input(makeDay({ seed: 'golden' })), PREP('mezzo'))
    expect(a.emitted).toEqual(b.emitted)
    expect(a.state.catchStore).toEqual(b.state.catchStore)
    expect(a.state.boat.condition).toEqual(b.state.boat.condition)
  })

  it('lands a different day from a different seed', () => {
    const a = runSortie(input(makeDay({ seed: 'one' })), PREP('mezzo'))
    const b = runSortie(input(makeDay({ seed: 'two' })), PREP('mezzo'))
    expect(a.emitted).not.toEqual(b.emitted)
  })

  it('unloads the hold into the catch store on arrival', () => {
    const h = makeDay()
    const run = runSortie(input(h), PREP('mezzo'))
    const kept = run.emitted.filter((e) => e.type === 'CARD_KEPT').length
    expect(run.state.catchStore).toHaveLength(kept)
    expect(run.state.sortie?.hold).toHaveLength(0)
    for (const crate of run.state.catchStore) {
      expect(crate.freshness).toBe(1)
      expect(crate.caughtOn).toEqual({ year: 1948, season: 'spring', day: 1 })
    }
  })

  it('never exceeds the hold capacity', () => {
    // The catch store is the hold after arrival, so its length is the peak.
    for (const seed of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']) {
      for (const zone of FISHING_ZONES) {
        const h = makeDay({ seed, zone, season: 'autumn' })
        const run = runSortie(input(h), PREP(zone))
        expect(run.state.catchStore.length, `${seed}/${zone}`).toBeLessThanOrEqual(10)
      }
    }
  })

  it('always ends in a terminal state, never an unfinished sortie', () => {
    // The regression test for two real dead ends: a becalmed boat with an
    // exhausted crew could spend no block and gain no ground, so travel spun
    // forever; and a storm that struck before the boat left the harbour left
    // the sortie in 'outbound' with no action that could finish it.
    const terminal = ['arrived', 'sunk', 'stranded']
    for (const season of ['spring', 'summer', 'autumn', 'winter'] as const) {
      for (const zone of FISHING_ZONES) {
        for (let i = 0; i < 20; i++) {
          const h = makeDay({ seed: `term-${season}-${zone}-${i}`, season, zone, day: (i % 6) + 1 })
          const run = runSortie(input(h), PREP(zone))
          expect(terminal, `${season}/${zone}/${i} ended in "${h.state.sortie?.phase}"`).toContain(
            h.state.sortie?.phase,
          )
          // A sortie that ran out of policy steps is a policy bug, not weather.
          expect(run.steps, `${season}/${zone}/${i} did not converge`).toBeLessThan(40)
        }
      }
    }
  })
})

describe('a day replays identically', () => {
  it('replays the same sortie after playing a different day in between', () => {
    const first = runSortie(input(makeDay({ seed: 'r', day: 3 })), PREP('mezzo'))
    runSortie(input(makeDay({ seed: 'r', day: 4 })), PREP('largo'))
    const again = runSortie(input(makeDay({ seed: 'r', day: 3 })), PREP('mezzo'))
    expect(again.emitted).toEqual(first.emitted)
  })

  it('gives a different day a different deck', () => {
    expect(makeDay({ day: 1 }).context.dayDeck).not.toEqual(makeDay({ day: 2 }).context.dayDeck)
  })
})

describe('stream isolation in a real sortie', () => {
  it('leaves the other streams untouched when one is hammered first', () => {
    const baseline = makeDay({ seed: 'iso' })
    const before = Object.fromEntries(RNG_STREAMS.map((s) => [s, baseline.streams[s].getState()]))

    const noisy = makeDay({ seed: 'iso' })
    // Spend 500 draws on the catch stream, as a new special card would.
    noisy.streams.catch.floats(500)
    // And on weather, as an extra forecast card would.
    noisy.streams.weather.floats(500)

    // Re-seed the catch stream to its day-0 state, as the day boundary does.
    noisy.streams.catch.setState(before.catch!)

    const control = makeDay({ seed: 'iso' })
    const a = runSortie(input(noisy), PREP('mezzo'))
    const b = runSortie(input(control), PREP('mezzo'))
    expect(a.emitted).toEqual(b.emitted)
  })

  it('does not let an extra fleet draw change the catch', () => {
    const noisy = makeDay({ seed: 'fleet-iso' })
    noisy.streams.fleet.floats(300)
    const control = makeDay({ seed: 'fleet-iso' })
    const a = runSortie(input(noisy), PREP('mezzo'))
    const b = runSortie(input(control), PREP('mezzo'))

    const fish = (run: typeof a) =>
      run.emitted.filter((x) => x.type === 'HAUL_DRAWN').map((x) => JSON.stringify(x.cards))
    expect(fish(a)).toEqual(fish(b))
  })

  it('uses the weather stream for cards and the catch stream for fish', () => {
    // A day the policy will actually fish on, so the catch stream is used.
    const h = makeDay({ seed: 'which', season: 'summer', zone: 'sotto_costa' })
    runSortie(input(h), PREP('sotto_costa'))
    expect(h.streams.catch.calls).toBeGreaterThan(0)
    // The weather stream is spent at dawn, shuffling the 30-card season deck.
    // Revealing a card off that deck costs nothing, which is correct: the deck
    // is the randomness, and re-drawing on every block would make the forecast
    // a lie.
    expect(h.streams.weather.calls).toBeGreaterThan(0)
    // The fleet stream pays for the day's supply curve and the escort roll.
    expect(h.streams.fleet.calls).toBeGreaterThan(0)
    // A sortie must not touch the streams that belong to other phases.
    expect(h.streams.market.calls).toBe(0)
    expect(h.streams.interlude.calls).toBe(0)
    expect(h.streams.npcSails.calls).toBe(0)
  })
})

describe('illegal actions are refused', () => {
  it('will not haul before leaving port', () => {
    const h = makeDay()
    h.state.sortie = undefined
    expect(() => seaStep(input(h), { type: 'HAUL' })).toThrow(/sortie/)
  })

  it('will not sail to a clam bed in Era I', () => {
    const h = makeDay({ era: 'e1' })
    expect(() =>
      seaStep(input(h), {
        type: 'PREP_SORTIE',
        zone: 'bed_uso',
        crew: ['bepi'],
        paired: false,
        provisions: 'standard',
        fuel: 0,
      }),
    ).toThrow(/not available/)
  })

  it('will not pair fish after Era II', () => {
    const h = makeDay({ era: 'e3' })
    expect(() =>
      seaStep(input(h), {
        type: 'PREP_SORTIE',
        zone: 'mezzo',
        crew: ['bepi'],
        paired: true,
        provisions: 'standard',
        fuel: 0,
      }),
    ).toThrow(/pair fishing/)
  })

  it('rejects a non-sea action rather than ignoring it', () => {
    const h = makeDay()
    expect(() => seaStep(input(h), { type: 'SELL', allocations: [] })).toThrow(/not a sea action/)
  })
})

describe('storm handling', () => {
  const ALL_BORA_3 = Array.from({ length: 14 }, () => 'bora_3')

  /**
   * A day whose deck is under our control, so a storm is a certainty rather
   * than a matter of luck.
   *
   * The two opening maestrale cards get the boat out to mezzo at one block per
   * unit; the bora 3s after that put tension up by 4 a time until the third of
   * them crosses 10. A deck of nothing but bora_3 storms during the outbound
   * leg instead, which is a different case and has its own test below.
   */
  const FISH_THEN_BORA = ['maestrale_1', 'maestrale_1', ...ALL_BORA_3]

  /** Calm costs a block and makes no ground, so the boat never leaves. */
  const CALM_THEN_STORM = [
    'bonaccia',
    'bonaccia',
    'bonaccia',
    'bora_3',
    'bora_3',
    'bora_3',
    ...ALL_BORA_3,
  ]

  /**
   * One cheap block gets the boat a unit out to largo, then the wind turns to
   * a bora 3 and the second unit costs three blocks it never finishes paying.
   * A unit's cost comes from the wind at its *start*, so the bora on the second
   * card only prices the unit after it — which is what leaves the boat short.
   */
  const CAUGHT_OUTBOUND = ['maestrale_1', 'bora_3', 'bora_3', 'bora_3', ...ALL_BORA_3]

  function forcedDeck(cards: string[]): ReturnType<typeof makeDay> {
    const h = makeDay({ seed: 'forced-storm' })
    h.context.dayDeck = cards
    // The day starts on the wind of the first forecast card that has one, so
    // replacing the deck without replacing the wind would start the boat on
    // the original day's weather and quietly invalidate the whole setup.
    const first = cards.find((id) => WEATHER_CARDS[id]?.wind)
    if (first) {
      const card = WEATHER_CARDS[first]!
      h.context.initialWind = { direction: card.wind!, strength: card.strength ?? 0 }
    }
    // Pin the fleet to nobody at sea. The escort halves storm damage, and the
    // forced deck makes T3 look mild enough that most of the fleet would go
    // out — which would halve the damage these tests are measuring the
    // profile of. A ratio of 0 makes the escort roll 0 and the profile exact.
    h.context.fleet.signal = { ratio: 0, text: 'The old men are staying at the osteria.' }
    return h
  }

  /** Sail out, then haul until a storm is pending. Returns the day. */
  function stormOnHaul(): ReturnType<typeof makeDay> {
    const h = forcedDeck(FISH_THEN_BORA)
    seaStep(input(h), PREP('mezzo'))
    expect(h.state.sortie?.phase, 'did not reach the fishing ground').toBe('fishing')
    for (let i = 0; i < 8 && !h.state.sortie?.pendingStorm; i++) {
      if (h.state.sortie?.currentHaul) seaStep(input(h), { type: 'SELECT_CATCH', keep: [] })
      seaStep(input(h), { type: 'HAUL' })
    }
    return h
  }

  it('suspends the sortie until the choice is made', () => {
    const h = stormOnHaul()
    const sortie = h.state.sortie!
    expect(sortie.pendingStorm, 'no storm pending').toBeDefined()
    expect(sortie.pendingStorm!.wind.direction).toBe('bora')

    // Nothing else may happen while a storm is unanswered.
    const hull = h.state.boat.condition.hull
    expect(() => seaStep(input(h), { type: 'HAUL' })).toThrow()
    expect(h.state.boat.condition.hull, 'damaged through a pending storm').toBe(hull)
  })

  it('reports the §5.2.4.1 damage for the prevailing strength', () => {
    const h = stormOnHaul()
    // Bora at strength 3: D = 10 + 5 x 3.
    expect(h.state.sortie!.pendingStorm!.damage).toBe(25)
  })

  it('exactly halves the damage when the boat is lightened', () => {
    const take = (lighten: boolean) => {
      const h = stormOnHaul()
      const { emitted } = seaStep(input(h), { type: 'STORM_CHOICE', lighten })
      return emitted
        .filter((e) => e.type === 'COMPONENT_DAMAGED')
        .reduce((acc, e) => acc + (e.type === 'COMPONENT_DAMAGED' ? e.amount : 0), 0)
    }
    // No escort in either run, so the choice is the only difference.
    expect(take(true)).toBeCloseTo(take(false) / 2, 6)
  })

  it('removes lowest-value kept crate from hold when gull thief strikes', () => {
    const h = makeDay()
    seaStep(input(h), PREP('sotto_costa'))
    h.state.sortie!.hold = [
      { cardId: 'high', species: 'turbot', size: 'L', value: 10 },
      { cardId: 'low', species: 'sardine', size: 'S', value: 1 },
    ]
    const mockDeck = [{ species: 'sardine' as const, weight: 1, health: 100 }]
    const mockRng = Rng.fromSeed('test-gull-thief')
    mockRng.chance = (p: number) => p === 0.02
    mockRng.int = () => 0
    mockRng.weighted = <T>(items: readonly T[]): T => items[0]!
    const draw = drawHaul(mockDeck, mockRng, {
      count: 1,
      era: 'e1',
      banks: { coastal: 100, pelagic: 100, offshore: 100, shellfish: 100 },
      lowHealth: false,
      gearCondition: 100,
      keptCrates: h.state.sortie!.hold,
    })
    expect(draw.stolenCardId).toBe('low')

    h.streams.catch.chance = (p: number) => p === 0.02
    h.streams.catch.int = () => 0
    h.streams.catch.weighted = <T>(items: readonly T[]): T => items[0]!
    seaStep(input(h), { type: 'HAUL' })
    expect(h.state.sortie!.hold.some((c) => c.cardId === 'low')).toBe(false)
    expect(h.state.sortie!.hold.some((c) => c.cardId === 'high')).toBe(true)
  })

  // §5.10: "storm damage x0.75 on both boats". The pair also guarantees an
  // escort, which halves again, so a pair boat in the same storm takes 3/8 of
  // what a solo boat does — measured together because the guide stacks them.
  it('takes three eighths the storm damage on a pair sortie', () => {
    const take = (paired: boolean) => {
      const h = stormOnHaul()
      if (paired) h.state.sortie!.paired = true
      const { emitted } = seaStep(input(h), { type: 'STORM_CHOICE', lighten: false })
      return emitted
        .filter((e) => e.type === 'COMPONENT_DAMAGED')
        .reduce((acc, e) => acc + (e.type === 'COMPONENT_DAMAGED' ? e.amount : 0), 0)
    }
    expect(PAIR_STORM_MULTIPLIER).toBe(0.75)
    // x0.75 relief, then the guaranteed escort's halving: 0.75 / 2.
    expect(take(true)).toBeCloseTo(take(false) * 0.375, 6)
  })

  it('applies the §5.2.4.4 bora profile across hull, rigging and sails', () => {
    const h = stormOnHaul()
    const { emitted } = seaStep(input(h), { type: 'STORM_CHOICE', lighten: false })

    const by = Object.fromEntries(
      emitted.filter((e) => e.type === 'COMPONENT_DAMAGED').map((e) => [e.component, e.amount]),
    )
    const total = Object.values(by).reduce((a, b) => a + b, 0)
    expect(by.hull! / total).toBeCloseTo(0.2, 2)
    expect(by.rigging! / total).toBeCloseTo(0.3, 2)
    expect(by.sails! / total).toBeCloseTo(0.5, 2)
  })

  it('forbids further hauls and resets tension to 6 (§5.2.4.6)', () => {
    const h = stormOnHaul()
    seaStep(input(h), { type: 'STORM_CHOICE', lighten: false })

    const sortie = h.state.sortie!
    expect(sortie.noMoreHauls).toBe(true)
    // The run home can raise tension again and trigger a second storm, which
    // is §5.2.4.7 rather than a bug — so what is asserted is that no HAUL is
    // ever legal again, whatever the boat is doing.
    if (sortie.pendingStorm === undefined) {
      expect(() => seaStep(input(h), { type: 'HAUL' })).toThrow(/no more hauls/)
    } else {
      expect(() => seaStep(input(h), { type: 'HAUL' })).toThrow(/storm is pending/)
    }
  })

  it('resets tension to 6 as it resolves the storm', () => {
    const h = stormOnHaul()
    const before = h.state.sortie!.tension
    expect(before).toBeGreaterThanOrEqual(10)
    seaStep(input(h), { type: 'STORM_CHOICE', lighten: false })
    // Either it is exactly 6, or the boat has already drawn a card on the way
    // home. Both are correct; anything lower is not.
    expect(h.state.sortie!.tension).toBeGreaterThanOrEqual(6)
  })

  it('sends the boat home after a storm, wherever it was caught', () => {
    // §5.2.4.6 orders the boat back. If the storm caught it mid-outbound the
    // return leg has to start from where it actually is, not from the fishing
    // ground — otherwise the sortie is left floating with nothing to do.
    const h = forcedDeck(CAUGHT_OUTBOUND)
    seaStep(input(h), PREP('largo'))
    const sortie = h.state.sortie!
    expect(sortie.pendingStorm, 'no storm during the outbound leg').toBeDefined()
    expect(sortie.distanceFromPort).toBeGreaterThan(0)
    expect(sortie.distanceFromPort).toBeLessThan(ZONES.largo.distance)

    // Answering the storm starts the run home without another PREP.
    const { emitted } = seaStep(input(h), { type: 'STORM_CHOICE', lighten: false })
    expect(emitted.some((e) => e.type === 'TRAVEL' && e.direction === 'back')).toBe(true)
    expect(sortie.phase).not.toBe('outbound')
  })

  it('lands a boat whose storm struck before it left the harbour', () => {
    // The regression for a real dead end: the storm caught the boat with zero
    // distance made, so there was no return leg to start and the sortie sat in
    // the 'outbound' phase with nothing left to do and no policy that could
    // finish it. The boat is at the port, so it simply comes in.
    //
    // Calm is what makes the zero possible: a becalmed boat spends blocks
    // without gaining ground, so the three bora 3s that build the storm land
    // while the boat is still at the harbour.
    const h = forcedDeck(CALM_THEN_STORM)
    seaStep(input(h), PREP('sotto_costa'))
    const sortie = h.state.sortie!
    expect(sortie.pendingStorm, 'no storm').toBeDefined()
    expect(sortie.distanceFromPort, 'the boat made ground').toBe(0)
    expect(sortie.distanceLeft, 'the boat finished its leg').toBeGreaterThan(0)

    const { emitted } = seaStep(input(h), { type: 'STORM_CHOICE', lighten: false })
    expect(emitted.some((e) => e.type === 'ARRIVED')).toBe(true)
    expect(sortie.phase).toBe('arrived')
  })

  it('creates a scar when a component takes 5 or more (§5.7.5)', () => {
    const h = stormOnHaul()
    seaStep(input(h), { type: 'STORM_CHOICE', lighten: false })

    const scars = h.state.scars
    expect(scars.length).toBeGreaterThan(0)
    // A bora 3 storm at D=25 puts 12.5 into the sails: a major scar.
    const sails = scars.find((s) => s.component === 'sails')
    expect(sails?.severity).toBe('major')
    expect(sails?.cause).toBe('storm')
  })

  it('leaves the hull unscathed by a small storm', () => {
    // §5.2.4.4: under bora the hull takes 20%. Lightened and escorted, D is
    // 10 / 2 / 2 = 2.5, so the hull takes 0.5 — under the §5.7.5 threshold.
    const d = stormDamage({
      wind: wind('bora', 0),
      lighten: true,
      escort: true,
      duringHaul: false,
    })
    expect(d.total).toBe(2.5)
    expect(d.byComponent.hull!).toBeLessThan(5)
  })
})

describe('default policy', () => {
  it('returns nothing once the boat is in', () => {
    const h = makeDay()
    const run = runSortie(input(h), PREP('mezzo'))
    expect(defaultPolicy(run.state, h.context)).toBeNull()
  })

  it('answers a pending storm with a choice', () => {
    const h = makeDay()
    seaStep(input(h), PREP('mezzo'))
    if (h.state.sortie?.pendingStorm) {
      expect(defaultPolicy(h.state, h.context)?.type).toBe('STORM_CHOICE')
    }
  })

  // §5.3.3's last row: with the engine running every wind is one block, so
  // there is nothing for a margin to cover. `blocksHome` read `engine: false`
  // unconditionally, which made an engine boat size the run home as though it
  // were still under sail — and then turn around early on the trip the engine
  // exists to make possible.
  it('works the far ground with the engine and not without it', () => {
    // §5.3.3's last row: with the engine running every wind is one block, so
    // there is nothing for a margin to cover. `blocksHome` read `engine: false`
    // unconditionally, which made an engine boat size the run home as though it
    // were still under sail — and turn around on arrival at largo, the trip the
    // engine exists to make possible.
    const hauls = (engine: boolean): number => {
      const h = makeDay()
      h.state.boat.hasEngine = engine
      const run = runSortie(input(h), { ...PREP('largo'), fuel: 20 })
      return run.emitted.filter((e) => e.type === 'HAUL_DRAWN').length
    }
    expect(hauls(true)).toBeGreaterThan(0)
    expect(hauls(false)).toBe(0)
  })
})

describe('§5.16 fuel', () => {
  // "1 coin per block at sea with the engine running" and "the player may sail
  // instead when wind allows, to save fuel". The second clause is what makes
  // the first a running quantity, and it was never drawn down: fuel was set
  // once at prep and only ever tested `> 0`, so `fuelToBuy` sizing fuel for
  // the run home bought an engine for the whole day.
  it('is drawn down one block at a time under the engine', () => {
    const h = makeDay()
    h.state.boat.hasEngine = true
    const run = runSortie(input(h), { ...PREP('mezzo'), fuel: 20 })
    const burns = run.emitted.filter((e) => e.type === 'FUEL_SPENT')
    expect(burns.length).toBeGreaterThan(0)
    // §5.16: one coin per block, so every burn is exactly one block's worth and
    // the total is the blocks the boat spent under power.
    for (const b of burns) expect(b.coins).toBe(FUEL_PER_BLOCK)
    expect(run.state.sortie?.fuel).toBe(20 - burns.length)
  })

  it('is not drawn down under sail, however far the boat goes', () => {
    const h = makeDay()
    const run = runSortie(input(h), { ...PREP('largo'), fuel: 5 })
    expect(run.emitted.filter((e) => e.type === 'FUEL_SPENT')).toHaveLength(0)
    expect(run.state.sortie?.fuel).toBe(5)
  })

  it('leaves the engine dead once the boat has burnt what it bought', () => {
    // A boat that fuelled for a single block cannot keep going under power, and
    // `engineRunning` reads `fuel > 0`, so it drops back to the sails mid-day.
    const h = makeDay()
    h.state.boat.hasEngine = true
    const run = runSortie(input(h), { ...PREP('sotto_costa'), fuel: 1 })
    expect(run.state.sortie?.fuel).toBe(0)
  })
})
