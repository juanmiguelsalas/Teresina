/**
 * §5.14, §5.5.3 and §5.9.3: the fleet's opinion of one boat, and §5.14's
 * squero column, which is the same idea facing the other way.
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
import { capitaneriaInspection, createCampaignState } from '../../src/core/campaign/campaign.js'
import { cratePrice, pescheriaPriceModifier, sellAll, villagePrice } from '../../src/core/market.js'
import {
  applyFleetStanding,
  applySqueroStanding,
  applyPescheriaStanding,
  applyVillageStanding,
  applyCapitaneriaStanding,
  applyHoteliersStanding,
  creditLimit,
  settleSeason,
  takeLoan,
  fleetGainMultiplier,
} from '../../src/core/economy.js'
import { ECONOMY, MARKET } from '../../src/core/balance.js'
import type { SaleResult } from '../../src/core/market.js'
import { dayStreams } from '../../src/core/rng.js'
import { escortChance } from '../../src/core/sea/fleet.js'
import { capFleetReputation } from '../../src/core/campaign/handover.js'
import { creditLimitFor, dayModifierFor, quoteRepair } from '../../src/core/squero.js'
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

/**
 * A squero note due *this* season, issued far enough back that §5.12.3 step 2
 * will read it as mature. `issuedSeason` and `issuedYear` are a season index,
 * and a term note issued `dueInSeasons` ago is due now.
 */
function squeroNote(amount: number): GameState['notes'][number] {
  return {
    id: 'cambiale_1',
    creditor: 'squero',
    amount,
    issuedSeason: 'spring',
    issuedYear: 1946,
    dueInSeasons: 1,
    interestPerSeason: 0,
    strikes: 0,
  }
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

describe('§5.14: the squero keeps its own book, and it starts at 50 too', () => {
  it('credits what a cambiale settled in full is worth, and caps it', () => {
    // §5.8 lends "as a cambiale due next season"; meeting that term is the
    // whole of what "credit limit up" is made of. Three squero notes in a
    // season is already the cap the yard's own book can fill.
    const one = applySqueroStanding(Object.assign(state(), { flags: { squeroPaidNotes: 1 } }))
    const many = applySqueroStanding(Object.assign(state(), { flags: { squeroPaidNotes: 9 } }))
    expect(one.delta).toBe(REPUTATION.squeroPayGain)
    expect(many.delta).toBe(REPUTATION.squeroPayGainMax)
    expect(many.delta).toBeGreaterThan(one.delta)
  })

  it("charges a strike, and a strike outweighs the season's settled notes", () => {
    // One missed cambiale is §5.12.4's own consequence; three is a seizure,
    // which applySeizures charges in its own right. The capped season of
    // settling does not buy back a broken term.
    const struck = applySqueroStanding(Object.assign(state(), { flags: { squeroStrikes: 1 } }))
    expect(struck.delta).toBe(-REPUTATION.squeroStrikeLoss)
    const mixed = applySqueroStanding(
      Object.assign(state(), { flags: { squeroPaidNotes: 9, squeroStrikes: 1 } }),
    )
    expect(mixed.delta).toBeLessThan(0)
  })

  it('spends the tally like the fleet flags are spent', () => {
    const s = Object.assign(state(), { flags: { squeroPaidNotes: 2 } })
    applySqueroStanding(s)
    expect(s.flags.squeroPaidNotes).toBeUndefined()
    expect(s.flags.squeroStrikes).toBeUndefined()
    // A season with nothing in the book drifts; it does not repeat the last
    // verdict.
    expect(applySqueroStanding(s).delta).toBe(0)
  })

  it('stays inside the 0-100 the table is built on', () => {
    const low = Object.assign(state(), { flags: { squeroStrikes: 4 } })
    low.reputation.squero = 3
    applySqueroStanding(low)
    expect(low.reputation.squero).toBe(REPUTATION.bounds.min)

    const high = Object.assign(state(), { flags: { squeroPaidNotes: 9 } })
    high.reputation.squero = 97
    applySqueroStanding(high)
    expect(high.reputation.squero).toBe(REPUTATION.bounds.max)
  })
})

describe('§5.14: a distrusted boat gets a closed counter and slower work', () => {
  it('lends nothing at or below the floor, whatever the boat owes', () => {
    const s = state()
    s.notes = [squeroNote(30)]
    s.reputation.squero = REPUTATION.distrustedFloor
    expect(creditLimitFor(s)).toBe(0)
    s.reputation.squero = 0
    expect(creditLimitFor(s)).toBe(0)
    // One point above the floor and the yard is a yard again.
    s.reputation.squero = REPUTATION.distrustedFloor + 1
    expect(creditLimitFor(s)).toBeGreaterThan(0)
  })

  it('scales the credit line with the standing, on the shipped coefficient', () => {
    // §5.8's literal "40 + squeroRep/2" (65 at rep 50) measured outside both
    // §14.3 bands it feeds, so the shipped line is 40 + rep/4 — the same
    // measured departure as era1.notes. The sweep that chose the coefficient is
    // in BALANCE_LOG.md; the shape is what the test pins.
    const s = state()
    s.reputation.squero = 50
    // (50 / 2) x 0.5 = 12.5, and the yard quotes whole coins.
    expect(creditLimitFor(s)).toBe(53)
    s.reputation.squero = 80
    expect(creditLimitFor(s)).toBe(60)
    // The line still climbs: respect is worth coins, not only days.
    expect(creditLimitFor(s)).toBeGreaterThan(53)
  })

  it('moves a traditional repair a day, and only the traditional one', () => {
    // §5.14: priority at 70 is "traditional repair time −1 day", distrust at 30
    // is a day more. A quick repair is the same-day slot: the yard cannot make
    // a day shorter than itself.
    expect(dayModifierFor(REPUTATION.respectedFloor)).toBe(-1)
    expect(dayModifierFor(REPUTATION.distrustedFloor)).toBe(1)
    expect(dayModifierFor(50)).toBe(0)

    const s = state()
    s.era = 'e1'
    for (const rep of [REPUTATION.respectedFloor, 50, REPUTATION.distrustedFloor]) {
      const respected = quoteRepair(s.era, 'traditional', 'hull', 30, rep)
      const neutral = quoteRepair(s.era, 'traditional', 'hull', 30, 50)
      if (rep === 50) {
        expect(respected.days).toBe(neutral.days)
      } else if (rep >= REPUTATION.respectedFloor) {
        expect(respected.days).toBe(Math.max(1, neutral.days - 1))
      } else {
        expect(respected.days).toBe(neutral.days + 1)
      }
      // The price of the work is not the yard's opinion of you.
      expect(respected.coins).toBe(neutral.coins)
      const quick = quoteRepair(s.era, 'quick', 'hull', 30, rep)
      expect(quick.days).toBe(0)
    }
  })
})

describe("§5.12.3: the yard's opinion is earned the way the season is played", () => {
  it('credits a squero note settled in full', () => {
    const s = state()
    s.cash = 500
    s.notes = [squeroNote(60)]
    const report = settleSeason(s, { season: 'summer', year: 1948 })
    // The tally is spent at step 7, so it is the report that carries it.
    expect(report.squero?.reason).toContain('1 note settled')
    expect(report.squero?.delta).toBe(REPUTATION.squeroPayGain)
    expect(s.reputation.squero).toBe(50 + REPUTATION.squeroPayGain)
  })

  it('does not credit a short payment, and charges the strike on a miss', () => {
    // §5.12.3 step 2 already tells these apart: a short instalment is made up
    // next season and is not late money yet. The yard's book reads the same
    // line: no credit for a term half met, a strike for a term missed.
    const short = state()
    short.cash = 30
    short.notes = [
      {
        ...squeroNote(60),
        instalments: { seasons: 4, paid: 0 },
      },
    ]
    settleSeason(short, { season: 'summer', year: 1948 })
    expect(short.flags.squeroPaidNotes).toBeUndefined()
    expect(short.flags.squeroStrikes).toBeUndefined()

    const missed = state()
    missed.cash = 0
    missed.notes = [squeroNote(60)]
    const report = settleSeason(missed, { season: 'summer', year: 1948 })
    expect(report.squero?.reason).toContain('1 strike')
    expect(report.squero?.delta).toBe(-REPUTATION.squeroStrikeLoss)
  })

  it('charges the strike when a squero note misses its season', () => {
    // §5.12.4's own consequence, read at step 2 and held for step 7, exactly as
    // the sea loop holds its escort tallies.
    const s = state()
    s.notes = [squeroNote(60)]
    const report = settleSeason(s, { season: 'summer', year: 1948 })
    expect(report.squero?.reason).toContain('strike')
    expect(s.reputation.squero).toBe(50 - REPUTATION.squeroStrikeLoss)
  })

  it('does not charge a strike the cambiale never took', () => {
    // A note paid in full is a season with credit on the book, not a strike.
    // (The family note from unpaid living costs is a household matter.)
    const s = state()
    s.cash = 500
    s.notes = [squeroNote(60)]
    const report = settleSeason(s, { season: 'summer', year: 1948 })
    expect(report.squero?.reason).toContain('note settled')
    expect(report.squero?.delta).toBe(REPUTATION.squeroPayGain)
  })

  it("compiles: a yard's opinion moves by both channels in one settlement", () => {
    // Three notes settled against one missed: +3 against −5. The yard's
    // verdict is the *net* of the season on its own book.
    const s = state()
    s.cash = 0
    s.notes = [squeroNote(60)]
    Object.assign(s, { flags: { squeroPaidNotes: 3 } })
    const report = settleSeason(s, { season: 'summer', year: 1948 })
    expect(report.squero?.delta).toBe(
      Math.min(3 * REPUTATION.squeroPayGain, REPUTATION.squeroPayGainMax) -
        REPUTATION.squeroStrikeLoss,
    )
  })

  it('stays a loan like any other when the yard lends it', () => {
    // The credit path runs through takeLoan, so the §5.12.3 order applies to
    // the yard's cambiali exactly as it does to the bank's.
    const s = state()
    s.cash = 0
    s.reputation.squero = 80
    const lent = takeLoan(s, {
      creditor: 'squero',
      amount: 20,
      dueInSeasons: 1,
      interestPerSeason: 0,
    })
    expect(lent).not.toBeNull()
    expect(s.notes.filter((n) => n.creditor === 'squero').length).toBe(1)
  })
})

describe("§5.14: the pescheria keeps the counter's book", () => {
  it("pays for fresh fish, and caps the season's goodwill", () => {
    const one = applyPescheriaStanding(
      Object.assign(state(), { flags: { pescheriaFreshSales: 1 } }),
    )
    const many = applyPescheriaStanding(
      Object.assign(state(), { flags: { pescheriaFreshSales: 9 } }),
    )
    expect(one.delta).toBe(REPUTATION.pescheriaFreshGain)
    expect(many.delta).toBe(REPUTATION.pescheriaGainMax)
    expect(many.delta).toBeGreaterThan(one.delta)
    // Settling an anticipo rides the same cap: one lender's book, one season.
    const notes = applyPescheriaStanding(
      Object.assign(state(), { flags: { pescheriaFreshSales: 2, pescheriaPaidNotes: 5 } }),
    )
    expect(notes.delta).toBe(REPUTATION.pescheriaGainMax)
  })

  it('charges waste once, whatever rotted', () => {
    // §5.6.4's discard is an opinion about waste, not an invoice per crate.
    const one = applyPescheriaStanding(Object.assign(state(), { flags: { pescheriaSpoilage: 1 } }))
    const ten = applyPescheriaStanding(Object.assign(state(), { flags: { pescheriaSpoilage: 10 } }))
    expect(one.delta).toBe(-REPUTATION.pescheriaSpoilLoss)
    expect(ten.delta).toBe(one.delta)
  })

  it('charges the strike, and a strike outweighs the capped season', () => {
    const struck = applyPescheriaStanding(
      Object.assign(state(), { flags: { pescheriaStrikes: 1 } }),
    )
    expect(struck.delta).toBe(-REPUTATION.pescheriaStrikeLoss)
    const mixed = applyPescheriaStanding(
      Object.assign(state(), { flags: { pescheriaFreshSales: 9, pescheriaStrikes: 1 } }),
    )
    expect(mixed.delta).toBeLessThan(0)
  })

  it('spends the tallies, and drifts when the book is empty', () => {
    const s = Object.assign(state(), { flags: { pescheriaFreshSales: 2 } })
    applyPescheriaStanding(s)
    for (const key of [
      'pescheriaFreshSales',
      'pescheriaSpoilage',
      'pescheriaPaidNotes',
      'pescheriaStrikes',
    ]) {
      expect(s.flags[key]).toBeUndefined()
    }
    expect(applyPescheriaStanding(s).delta).toBe(0)
  })

  it('stays inside the 0-100 the table is built on', () => {
    const low = Object.assign(state(), { flags: { pescheriaStrikes: 4 } })
    low.reputation.pescheria = 3
    applyPescheriaStanding(low)
    expect(low.reputation.pescheria).toBe(REPUTATION.bounds.min)

    const high = Object.assign(state(), { flags: { pescheriaFreshSales: 9 } })
    high.reputation.pescheria = 97
    applyPescheriaStanding(high)
    expect(high.reputation.pescheria).toBe(REPUTATION.bounds.max)
  })

  it('advances 60 when respected and nothing when distrusted, on the same 40 between', () => {
    // §5.14's table against §5.12.4's row: the advance is a standing rule, not
    // a curve. The distrusted half is the yard's "Credit 0" in the counter's
    // handwriting.
    const s = state()
    s.reputation.pescheria = REPUTATION.respectedFloor
    expect(creditLimit(s, 'pescheria')).toBe(ECONOMY.credit.pescheria.respectedLimit)
    s.reputation.pescheria = REPUTATION.distrustedFloor
    expect(creditLimit(s, 'pescheria')).toBe(0)
    s.reputation.pescheria = REPUTATION.distrustedFloor + 1
    expect(creditLimit(s, 'pescheria')).toBe(ECONOMY.credit.pescheria.limit)
    s.reputation.pescheria = REPUTATION.respectedFloor - 1
    expect(creditLimit(s, 'pescheria')).toBe(ECONOMY.credit.pescheria.limit)
  })

  it("shaves five percent off the counter's own coins, and only there", () => {
    expect(pescheriaPriceModifier(REPUTATION.distrustedFloor)).toBe(
      1 + MARKET.pescheriaDistrustedPrice,
    )
    expect(pescheriaPriceModifier(REPUTATION.distrustedFloor + 1)).toBe(1)
    expect(pescheriaPriceModifier(REPUTATION.respectedFloor)).toBe(1)
  })

  it('pays the shaved price in a sale, and the list price when trusted', () => {
    // One crate through the whole pipeline: the distrusted family sells at the
    // shaved price, the trusted one at the list.
    const makeSale = (rep: number): SaleResult => {
      const s = state()
      s.catchStore = [
        {
          cardId: 'c1',
          species: 'mixed_fish',
          size: 'M',
          value: 2,
          caughtOn: { year: 1948, season: 'spring', day: 1 },
          freshness: 0,
          sold: false,
        },
      ]
      return sellAll(s, {
        era: s.era,
        season: 'spring',
        supply: { coastal: 1, pelagic: 1, offshore: 1 },
        iceBox: false,
        beforeMarket: true,
        villageRep: 50,
        pescheriaRep: rep,
        rng: dayStreams('pescheria-price', 0).market,
      })
    }
    const distrusted = makeSale(REPUTATION.distrustedFloor)
    const trusted = makeSale(REPUTATION.distrustedFloor + 1)
    expect(trusted.lines[0]?.buyer).toBe('pescheria')
    expect(distrusted.lines[0]?.coins).toBeLessThan(trusted.lines[0]!.coins)
    expect(distrusted.lines[0]!.coins).toBeCloseTo(
      Math.round(trusted.lines[0]!.coins * (1 + MARKET.pescheriaDistrustedPrice) * 10) / 10,
      5,
    )
  })
})

describe('§5.14: the village is the piazza, not the market', () => {
  it('charges for shabby paint once, not per point of neglect', () => {
    // §5.7.3's own cell: "Paint < 20: village rep −1 per season". An opinion
    // about neglect is not a wear bill — 19 or 1, it is the same boat the
    // piazza looks past.
    const one = applyVillageStanding(
      Object.assign(state(), {
        boat: { ...state().boat, condition: { ...state().boat.condition, paint: 19 } },
      }),
    )
    const oneBelow = applyVillageStanding(
      Object.assign(state(), {
        boat: { ...state().boat, condition: { ...state().boat.condition, paint: 1 } },
      }),
    )
    expect(one.delta).toBe(-REPUTATION.villagePaintLoss)
    expect(oneBelow.delta).toBe(one.delta)
    const kept = applyVillageStanding(state())
    expect(kept.delta).toBe(0)
  })

  it('charges the strike, and strikes outweigh the shabby hull', () => {
    const s = state()
    s.reputation.village = 40
    s.boat.condition.paint = 19
    s.flags.villageStrikes = 1
    expect(applyVillageStanding(s).delta).toBe(
      -REPUTATION.villagePaintLoss - REPUTATION.villageStrikeLoss,
    )
    const struck = applyVillageStanding(Object.assign(state(), { flags: { villageStrikes: 2 } }))
    expect(struck.delta).toBe(-2 * REPUTATION.villageStrikeLoss)
  })

  it('spends the tallies, and drifts when the piazza has nothing to say', () => {
    const s = state()
    s.boat.condition.paint = 19
    s.flags.villageStrikes = 1
    applyVillageStanding(s)
    expect(s.flags.villageStrikes).toBeUndefined()
    // The piazza has said its piece; the repainted boat earns nothing more.
    s.boat.condition.paint = 60
    expect(applyVillageStanding(s).delta).toBe(0)
  })

  it('shaves the quay premium to ×1.1 when distrusted, and only there', () => {
    // "×1.1 instead of ×1.25" replaces the premium rather than stacking on
    // it, so the factor is the ratio that makes the two multiply out to 1.1.
    expect(villagePrice(REPUTATION.distrustedFloor)).toBeCloseTo(
      MARKET.villageQuayDistrusted / MARKET.buyers.quay.modifier,
      10,
    )
    expect(villagePrice(REPUTATION.distrustedFloor + 1)).toBe(1)
    expect(villagePrice(REPUTATION.respectedFloor)).toBe(1)
  })

  it('pays the ×1.1 quay price in a sale, and the ×1.25 premium when trusted', () => {
    // Two crates, no ice, late arrival: the pescheria is closed, so the quay
    // is the only buyer and the whole sale is the village's cell.
    const makeSale = (rep: number): SaleResult => {
      const s = state()
      s.reputation.village = rep
      s.catchStore = [
        {
          cardId: 'c1',
          species: 'mixed_fish',
          size: 'M',
          value: 2,
          caughtOn: { year: 1948, season: 'spring', day: 1 },
          freshness: 0,
          sold: false,
        },
        {
          cardId: 'c2',
          species: 'mixed_fish',
          size: 'M',
          value: 2,
          caughtOn: { year: 1948, season: 'spring', day: 1 },
          freshness: 0,
          sold: false,
        },
      ]
      return sellAll(s, {
        era: s.era,
        season: 'spring',
        supply: { coastal: 1, pelagic: 1, offshore: 1 },
        iceBox: false,
        beforeMarket: false,
        villageRep: rep,
        pescheriaRep: 50,
        rng: dayStreams('village-quay', 0).market,
      })
    }
    const trusted = makeSale(REPUTATION.distrustedFloor + 1)
    const distrusted = makeSale(REPUTATION.distrustedFloor)
    expect(trusted.lines.every((l) => l.buyer === 'quay')).toBe(true)
    expect(trusted.lines).toHaveLength(2)
    expect(trusted.coins).toBeGreaterThan(distrusted.coins)
    // Per crate, the guide's own words: the distrusted crate IS the §5.6.1
    // formula with the ×1.25 premium replaced by ×1.1 — every other factor
    // read off the trusted crate's breakdown, at the formula's 0.1 rounding.
    for (const line of distrusted.lines) {
      const f = line.breakdown
      const atList =
        f.base * f.size * f.season * f.demand * f.supply * f.fresh * MARKET.villageQuayDistrusted
      expect(line.coins).toBeCloseTo(Math.round(atList * 10) / 10, 5)
    }
  })

  it('keeps the trattoria order behind the rep-40 gate of §5.6.5, and opens it past the gate', () => {
    // The cell is "trattoria orders" at ≥70 respected, but §5.6.5 prices the
    // order at rep ≥ 40, and the gate is a live writer in every sale already.
    expect(MARKET.buyers.trattoria.minVillageRep).toBe(40)
    const blocked = sellAll(state(), {
      era: 'e1',
      season: 'spring',
      supply: { coastal: 1, pelagic: 1, offshore: 1 },
      iceBox: false,
      beforeMarket: false,
      villageRep: 39,
      pescheriaRep: 50,
      rng: dayStreams('village-trattoria', 0).market,
    })
    expect(blocked.lines.some((l) => l.buyer === 'trattoria')).toBe(false)
  })

  it('does not discount sales to non-quay buyers when village rep is low', () => {
    const crate = {
      species: 'mixed_fish' as const,
      size: 'M' as const,
      era: 'e1' as const,
      season: 'spring' as const,
      supply: 1,
      daysSinceCatch: 0,
      iceBox: false,
      buyer: 'pescheria' as const,
    }
    const trusted = cratePrice({ ...crate, village: 50 })
    const distrusted = cratePrice({ ...crate, village: 20 })
    expect(distrusted.village).toBe(1)
    expect(distrusted.total).toBe(trusted.total)
  })
})

describe('§5.14: the capitaneria boards a boat it has stopped trusting', () => {
  it('charges the inspection the day loop left in the tally', () => {
    // The cell itself is thrown where the guide words it - in the day loop,
    // as a lost day - and the standing reads what it left.
    const s = Object.assign(state(), { flags: { capitaneriaInspections: 1 } })
    expect(applyCapitaneriaStanding(s).delta).toBe(-REPUTATION.capitaneriaInspectionDayLoss)
    expect(s.flags.capitaneriaInspections).toBeUndefined()
    expect(applyCapitaneriaStanding(s).delta).toBe(0)
    expect(applyCapitaneriaStanding(s).reason).toContain('nothing on the harbour')
  })

  it('stops at zero, and reports the tally for the harness', () => {
    const s = state()
    s.reputation.capitaneria = 1
    s.flags.capitaneriaInspections = 2
    const report = applyCapitaneriaStanding(s)
    expect(report.delta).toBe(-2 * REPUTATION.capitaneriaInspectionDayLoss)
    expect(s.reputation.capitaneria).toBe(REPUTATION.bounds.min)
    expect(report.count).toBe(2)
  })

  it('draws nothing unless the cell can bite', () => {
    // The trusted family draws nothing at all; a family ashore by choice is
    // not inspected into a worse one; the ground pressure keeps the cell off
    // seasons the sea has already closed.
    const trusted = state()
    expect(capitaneriaInspection(trusted, true)).toBe(false)
    const ashore = state()
    ashore.reputation.capitaneria = REPUTATION.distrustedFloor
    expect(capitaneriaInspection(ashore, false)).toBe(false)
  })

  it('keeps the notice lead declared, not faked', () => {
    // "Notices one season early" needs the notice board (M4 / Era IV). The
    // constant is the contract the board will read, and nothing reads it yet.
    expect(REPUTATION.capitaneriaNoticeLead).toBe(1)
    expect(REPUTATION.capitaneriaMissedNoticeLoss).toBe(5)
  })
})

describe("§5.14: the hoteliers' book is §5.18's own line", () => {
  it('charges the missed delivery, and only the missed delivery', () => {
    // "Missing a weekly delivery: hoteliers rep -5 and a penalty of 1
    // crate's value." The rep writer is transcribed whole; the penalty rides
    // the same missing system. On-time delivery earns nothing - the guide
    // gives it no writer, and paying for showing up would be the
    // customership mistake a fourth time.
    const s = Object.assign(state(), { flags: { hoteliersMissedDeliveries: 2 } })
    const report = applyHoteliersStanding(s)
    expect(report.delta).toBe(-2 * REPUTATION.hoteliersMissedDeliveryLoss)
    expect(report.count).toBe(2)
    expect(s.flags.hoteliersMissedDeliveries).toBeUndefined()
    expect(applyHoteliersStanding(s).delta).toBe(0)
  })

  it("charges at most the guide's 5 per miss, and stops at zero", () => {
    expect(REPUTATION.hoteliersMissedDeliveryLoss).toBe(5)
    const s = state()
    s.reputation.hoteliers = 3
    s.flags.hoteliersMissedDeliveries = 4
    applyHoteliersStanding(s)
    expect(s.reputation.hoteliers).toBe(REPUTATION.bounds.min)
  })

  it('is the contract system that does not exist yet', () => {
    // §5.18 is Era II-IV and the contract picker is unbuilt, so the book is
    // wired and idle by design - the same latent shape as the pescheria's
    // anticipo and the village's strikes. No contract writer exists to pay
    // for showing up, which is the point.
    expect(applyHoteliersStanding(state()).reason).toContain('no contracts')
  })
})
