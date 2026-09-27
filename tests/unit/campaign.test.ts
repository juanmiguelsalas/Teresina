import { describe, expect, it } from 'vitest'
import {
  beginDay,
  effectiveHold,
  seaStep,
  type SeaInput,
  type SeaStreams,
} from '../../src/core/sea/sortie.js'
import {
  createCampaignState,
  paySortieCosts,
  visitSquero,
} from '../../src/core/campaign/campaign.js'
import { installEngine } from '../../src/core/squero.js'
import {
  chooseZone,
  fuelToBuy,
  shouldPair,
  shouldSail,
  PROFILES,
  type BotProfile,
  type BotView,
} from '../../src/core/campaign/bots.js'
import { PAIR_SHARED_HOLD, PAIR_VALUE_SHARE, staminaPool } from '../../src/core/balance.js'
import { baseValue } from '../../src/core/sea/catch.js'
import { sellAll } from '../../src/core/market.js'
import { dayStreams } from '../../src/core/rng.js'
import { settleSeason, updateBanks, boatDebtDue } from '../../src/core/economy.js'
import type {
  Action,
  BankGroup,
  CatchCard,
  GameState,
  HauledCard,
  ZoneId,
} from '../../src/core/types.js'

const PREP = (zone: ZoneId = 'sotto_costa'): Extract<Action, { type: 'PREP_SORTIE' }> => ({
  type: 'PREP_SORTIE',
  zone,
  crew: ['bepi', 'nina'],
  paired: false,
  provisions: 'standard',
  fuel: 0,
})

/** A boat at sea with a haul of the given cards waiting to be kept or let go. */
function atSeaWithHaul(sizes: ('S' | 'M' | 'L')[]): {
  state: GameState
  input: SeaInput
  context: SeaInput['context']
  streams: SeaStreams
} {
  const state = createCampaignState({ seed: 'probe', bot: 'pro', years: 1 })
  const streams = dayStreams('probe', 0) as SeaStreams
  const { context } = beginDay(state, streams)
  seaStep({ state, streams, context }, PREP())
  const haul: HauledCard[] = sizes.map((size, i) => {
    const card: CatchCard = { kind: 'fish', id: 'mixed_fish', size, bank: 'coastal' as BankGroup }
    return { cardId: `crate_test_${i}`, card }
  })
  state.sortie!.currentHaul = haul
  state.sortie!.phase = 'fishing'
  return { state, input: { state, streams, context }, context, streams }
}

describe('§5.4.3 into §5.5.2: the season tallies the settlement reads', () => {
  it('tallies a released small fish as a release and a credit to its ground', () => {
    const { state, input } = atSeaWithHaul(['S'])
    seaStep(input, { type: 'SELECT_CATCH', keep: [] })

    expect(state.flags.smallReleased).toBe(1)
    expect(state.flags.smallKept).toBeUndefined()
    // +0.3 for a release (§5.4.3), held for the settlement rather than applied.
    expect((state.flags.playerBankNet as Record<string, number>).coastal).toBeCloseTo(0.3, 5)
    expect(state.banks.coastal).toBe(85)
  })

  it('tallies a kept small fish as a keep and a debit to its ground', () => {
    const { state, input } = atSeaWithHaul(['S'])
    seaStep(input, { type: 'SELECT_CATCH', keep: ['crate_test_0'] })

    expect(state.flags.smallKept).toBe(1)
    expect(state.flags.smallReleased).toBeUndefined()
    // -0.5 for a kept small fish.
    expect((state.flags.playerBankNet as Record<string, number>).coastal).toBeCloseTo(-0.5, 5)
  })

  it('counts neither a release nor a keep for a card the hold could not take', () => {
    const { state, input } = atSeaWithHaul(['S'])
    // The hold is full, so the crate the bot asked for cannot be stowed.
    state.sortie!.hold = Array.from({ length: 10 }, (_, i) => ({
      cardId: `filler_${i}`,
      species: 'mixed_fish',
      size: 'M' as const,
      value: 2,
    }))
    seaStep(input, { type: 'SELECT_CATCH', keep: ['crate_test_0'] })

    expect(state.flags.smallReleased).toBeUndefined()
    expect(state.flags.smallKept).toBeUndefined()
    expect(state.flags.playerBankNet).toBeUndefined()
  })

  it('spends the tallies at the settlement and starts the next season clean', () => {
    const { state, input } = atSeaWithHaul(['S', 'S'])
    seaStep(input, { type: 'SELECT_CATCH', keep: ['crate_test_0'] })

    // natural 3 - pressure 3 + one release (+0.3) and one keep (-0.5) = 84.8.
    // natural and pressure cancel in Era I, so §6.1's 85 is the line a family
    // holds by not making a moral decision either way, and every point off it
    // is something the player did.
    const after = updateBanks(state, 'spring')
    expect(after.coastal).toBeCloseTo(84.8, 5)
    expect(state.flags.playerBankNet).toBeUndefined()
    expect(state.flags.smallKept).toBeUndefined()
    expect(state.flags.smallReleased).toBeUndefined()

    // A second settlement is the next season's, and it must not re-apply this
    // season's tally: that would compound every release for ever. Winter is
    // used because its +5 makes the two cases a point apart rather than a
    // fifth of one — 86.8 if the tally was spent, 86.6 if it was charged twice.
    const next = updateBanks(state, 'winter')
    expect(next.coastal).toBeCloseTo(86.8, 5)
  })
})

describe('the money a catch actually earns', () => {
  it('pays the household, not just the report', () => {
    // Regression: sellAll priced the crates and returned a total without ever
    // crediting state.cash, so a campaign could report a season's income while
    // the family still held the coins it started with. Every other symptom of
    // that bug looked like a balance problem.
    const state = createCampaignState({ seed: 'probe', bot: 'pro', years: 1 })
    state.cash = 25
    state.catchStore = [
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
    const sale = sellAll(state, {
      era: state.era,
      season: 'spring',
      supply: { coastal: 1, pelagic: 1, offshore: 1 },
      iceBox: false,
      beforeMarket: true,
      villageRep: 50,
      rng: dayStreams('probe', 0).market,
    })
    expect(sale.coins).toBeGreaterThan(0)
    expect(state.cash).toBe(25 + sale.coins)
  })
})

describe('§5.12.4 interest runs on money that is actually late', () => {
  it('does not compound a cambiale that has not come due yet', () => {
    // Regression: the overdue rate was applied to every note every season, so
    // ten 24-coin notes grew whether or not they were payable and the schedule
    // became a cliff.
    const state = createCampaignState({ seed: 'probe', bot: 'pro', years: 1 })
    // Cash enough that §5.12.3's living costs are paid in full, so the only
    // thing this settlement can do to a note is charge interest on it.
    state.cash = 200
    const before = state.notes.map((n) => n.amount)

    settleSeason(state, { season: 'spring', year: 1948 })

    // Spring 1948 settles before the first note falls due in summer, so no
    // note is late and no note grows.
    expect(state.notes.map((n) => n.amount)).toEqual(before)
    expect(state.notes.every((n) => n.strikes === 0)).toBe(true)
  })

  it('does compound a note that took a strike', () => {
    const state = createCampaignState({ seed: 'probe', bot: 'pro', years: 1 })
    state.cash = 0 // cannot pay the summer note, so it strikes
    settleSeason(state, { season: 'summer', year: 1948 })
    const late = state.notes.find((n) => n.strikes > 0)!
    const afterStrike = late.amount
    expect(afterStrike).toBeGreaterThan(0)

    settleSeason(state, { season: 'autumn', year: 1948 })
    expect(late.amount).toBeGreaterThan(afterStrike)
  })
})

describe('§14.1: the three rules the cautious bot was not playing', () => {
  const view = (state: GameState, profile = PROFILES.cautious): BotView => ({
    state,
    profile,
    rng: dayStreams('probe', 0).events,
    fleetRatio: 0.8,
    visibleTension: 1,
  })

  // §14.1 verbatim: "always hauls out in winter". The code used to refuse the
  // whole season, which is a fourth of the calendar and the season the guide
  // names. It cost 16 points of a 70-85% target on its own.
  it('hauls out in winter', () => {
    const state = createCampaignState({ seed: 'probe', bot: 'cautious', years: 1 })
    state.date.season = 'winter'
    expect(shouldSail(view(state))).toBe(true)

    // The forecast still governs it: a winter storm is still a reason to stay.
    expect(shouldSail({ ...view(state), visibleTension: 4 })).toBe(false)
  })

  // §14.1 verbatim: "pays notes first". The settlement order of §5.12.3 is not
  // the bot's to change; what the bot chooses is what it spends the money on.
  it('reserves what the boat already owes before it mends anything', () => {
    const state = createCampaignState({ seed: 'probe', bot: 'cautious', years: 1 })
    state.notes = [
      {
        id: 'cambiale_1',
        creditor: 'boat',
        amount: 40,
        issuedSeason: 'spring',
        issuedYear: 1948,
        dueInSeasons: 1,
        interestPerSeason: 0.1,
        strikes: 0,
      },
    ]
    expect(boatDebtDue(state, 'summer', 1948)).toBe(40)
    // A note that took a strike is still owed, and §5.12.5 keeps the interest
    // running on it, so it counts at full until it is cleared.
    state.notes[0]!.strikes = 1
    state.notes[0]!.issuedYear = 1950
    expect(boatDebtDue(state, 'spring', 1948)).toBe(40)
  })

  it('leaves the note money in the yard budget rather than spending it on nets', () => {
    const withNote = (owed: number): number => {
      const state = createCampaignState({ seed: 'probe', bot: 'cautious', years: 1 })
      state.cash = 200
      state.boat.condition.gear = 10 // below §5.8's replacement threshold
      state.date.season = 'summer'
      state.date.year = 1949
      state.notes = [
        {
          id: 'cambiale_1',
          creditor: 'boat',
          amount: owed,
          issuedSeason: 'spring',
          issuedYear: 1948,
          dueInSeasons: 1,
          interestPerSeason: 0,
          strikes: 0,
        },
      ]
      visitSquero(state, PROFILES.cautious)
      return state.cash
    }

    // §14.1 "pays notes first": 200 in hand and a 15-coin net. With the boat
    // owing 150 of it, the yard may only have the rest, and 200 - 15 - 210 is
    // negative, so the family banks instead of mending and keeps its net until
    // it can. What the yard does not spend, the household has.
    expect(withNote(150)).toBe(200)
    // With nothing owed the same 200 buys the net outright, and 185 is left.
    expect(withNote(0)).toBe(185)
  })

  it('does not count the household living note as a boat debt', () => {
    // `addOverdue(state, 'family', ...)` is §5.12.3's unpaid living costs, and
    // it is a household matter, not something the yard should reserve against.
    const state = createCampaignState({ seed: 'probe', bot: 'cautious', years: 1 })
    state.notes = [
      {
        id: 'cambiale_1',
        creditor: 'family',
        amount: 30,
        issuedSeason: 'spring',
        issuedYear: 1948,
        dueInSeasons: 1,
        interestPerSeason: 0.1,
        strikes: 0,
      },
    ]
    expect(boatDebtDue(state, 'summer', 1948)).toBe(0)
  })
})

describe('a boat that cannot fish does not sail', () => {
  const view = (state: GameState) => ({
    state,
    profile: PROFILES.pro,
    rng: dayStreams('probe', 0).events,
    fleetRatio: 0.8,
    visibleTension: 1,
  })

  it('stays ashore with a net at 0, which §5.7.3 says cannot haul', () => {
    const state = createCampaignState({ seed: 'probe', bot: 'pro', years: 1 })
    expect(shouldSail(view(state))).toBe(true)

    state.boat.condition.gear = 0
    expect(shouldSail(view(state))).toBe(false)
  })

  it('still respects the forecast and the season', () => {
    const state = createCampaignState({ seed: 'probe', bot: 'pro', years: 1 })

    // §14.1 pro goes out below a visible tension of 5.
    expect(shouldSail(view({ ...state, flags: {} } as GameState))).toBe(true)
    expect(shouldSail({ ...view(state), visibleTension: 7 })).toBe(false)
  })
})

describe('§5.10, the partner boat', () => {
  const state = createCampaignState({ seed: 'probe', bot: 'pro', years: 1 })
  const view = (over: Partial<BotView> = {}): BotView => ({
    state,
    profile: PROFILES.pro,
    rng: dayStreams('probe', 0).events,
    fleetRatio: 0.8,
    visibleTension: 1,
    ...over,
  })

  it('offers a pair only in the far ground, and never inshore', () => {
    expect(shouldPair(view(), 'sotto_costa', 0)).toBe(false)
    expect(shouldPair(view(), 'mezzo', 0)).toBe(true)
    expect(shouldPair(view(), 'largo', 0)).toBe(true)
  })

  // §5.10: "up to 2 per week" and "offered at dawn if partnership >= 40".
  it('honours the two-a-week limit and the partnership threshold', () => {
    expect(shouldPair(view(), 'mezzo', 1)).toBe(true)
    expect(shouldPair(view(), 'mezzo', 2)).toBe(false)

    const cold = createCampaignState({ seed: 'probe', bot: 'pro', years: 1 })
    cold.partnership = 39
    expect(shouldPair(view({ state: cold }), 'mezzo', 0)).toBe(false)
    cold.partnership = 40
    expect(shouldPair(view({ state: cold }), 'mezzo', 0)).toBe(true)
  })

  // §5.10 is titled "The partner boat (Era I–II)" and `prepSortie` throws
  // outside it, so a bot that sailed on would end the day on an illegal action.
  it('stops pairing after Era II', () => {
    const later = createCampaignState({ seed: 'probe', bot: 'pro', years: 1 })
    later.era = 'e3'
    expect(shouldPair(view({ state: later }), 'mezzo', 0)).toBe(false)
  })

  it('gives a pair sortie the combined hold of 20 crates', () => {
    const { state: atSea } = atSeaWithHaul(['M', 'M', 'M'])
    // §5.3.5: 10 crates alone.
    expect(effectiveHold(atSea, atSea.sortie)).toBe(10)

    atSea.sortie!.paired = true
    expect(effectiveHold(atSea, atSea.sortie)).toBe(PAIR_SHARED_HOLD)
    expect(PAIR_SHARED_HOLD).toBe(20)
  })

  it('stows 20 crates on a pair sortie where 10 would have spilled', () => {
    const { state: atSea, input } = atSeaWithHaul(Array.from({ length: 12 }, () => 'M' as const))
    atSea.sortie!.paired = true
    seaStep(input, {
      type: 'SELECT_CATCH',
      keep: atSea.sortie!.currentHaul!.map((h) => h.cardId),
    })
    expect(atSea.sortie!.hold.length).toBe(12)
  })

  // §5.10's split, applied on unload, so the price board and the buyers' quotas
  // see one crate worth the household's share of it. `balance.json` carries the
  // reasoning for the departure from the guide's 0.5.
  it('halves the value of a pair sortie on the way into the store', () => {
    const { state: atSea, input } = atSeaWithHaul(['L'])
    atSea.sortie!.paired = true
    const full = atSea.sortie!.currentHaul!.length
    seaStep(input, {
      type: 'SELECT_CATCH',
      keep: atSea.sortie!.currentHaul!.map((h) => h.cardId),
    })
    expect(atSea.sortie!.hold.length).toBe(full)
    expect(atSea.sortie!.hold[0]!.value).toBe(baseValue('mixed_fish', 'L', atSea.date.season))
    expect(PAIR_VALUE_SHARE).toBe(0.7)

    // The split lands on unload, so it is the store that carries half.
    atSea.sortie!.phase = 'return'
    atSea.sortie!.distanceLeft = 0
    seaStep(input, { type: 'RETURN' })
    expect(atSea.catchStore).toHaveLength(1)
    expect(atSea.catchStore[0]!.value).toBeCloseTo(
      baseValue('mixed_fish', 'L', atSea.date.season) * PAIR_VALUE_SHARE,
      5,
    )
  })

  it('refuses a pair sortie inshore, and one outside Era I–II', () => {
    const fresh = createCampaignState({ seed: 'probe', bot: 'pro', years: 1 })
    const streams = dayStreams('probe', 0) as SeaStreams
    const input = { state: fresh, streams, context: beginDay(fresh, streams).context }
    expect(() => seaStep(input, { ...PREP('sotto_costa'), paired: true })).toThrow(/mezzo or largo/)

    const late = createCampaignState({ seed: 'probe', bot: 'pro', years: 1 })
    late.era = 'e3'
    const lateStreams = dayStreams('probe', 0) as SeaStreams
    const lateInput = {
      state: late,
      streams: lateStreams,
      context: beginDay(late, lateStreams).context,
    }
    expect(() => seaStep(lateInput, { ...PREP('mezzo'), paired: true })).toThrow(/Era II/)
  })

  // §5.3.5: the pool is 4 + 2 a crew, and §5.10's partner is a crew. A pair
  // sortie sails with three, and the two extra points of stamina are what stop
  // a long day from ending with an exhausted crew and the whole catch at sea.
  it('sails the partner boat as a third of crew', () => {
    const state = createCampaignState({ seed: 'probe', bot: 'pro', years: 1 })
    expect(staminaPool(2)).toBe(8)
    expect(staminaPool(3)).toBe(10)

    const streams = dayStreams('probe', 0) as SeaStreams
    const solo = createCampaignState({ seed: 'probe', bot: 'pro', years: 1 })
    seaStep(
      { state: solo, streams, context: beginDay(solo, streams).context },
      {
        ...PREP('mezzo'),
        paired: false,
      },
    )
    expect(solo.sortie!.staminaMax).toBe(8)

    const paired = createCampaignState({ seed: 'probe', bot: 'pro', years: 1 })
    const input = { state: paired, streams, context: beginDay(paired, streams).context }
    seaStep(input, { ...PREP('mezzo'), crew: ['bepi', 'nina', 'tonino'], paired: true })
    expect(paired.sortie!.staminaMax).toBe(10)
    expect(paired.sortie!.crew).toContain('tonino')
    void state
  })

  // The point of §5.10 is that it puts a bot on water the block filter refuses.
  // Without this, a bot that pairs is still sent inshore and the whole rule is
  // unreachable in play, which is how it sat transcribed and unexercised.
  it('lets a bot that pairs sail water a solo bot cannot afford', () => {
    const ZONES: ZoneId[] = ['sotto_costa', 'mezzo', 'largo']
    const state = createCampaignState({ seed: 'probe', bot: 'pro', years: 1 })
    const pick = (profile: BotProfile, fleetRatio = 1) =>
      chooseZone(
        { state, profile, rng: dayStreams('probe', 0).events, fleetRatio, visibleTension: 1 },
        ZONES,
      )

    // A solo boat is held to `sotto_costa` by `dayHoldsRoundTrip`.
    expect(pick({ ...PROFILES.pro, pairsWithTonino: false })).toBe('sotto_costa')
    // With §5.10's shared hold the crossing is worth making at 2 units.
    expect(pick({ ...PROFILES.pro, pairsWithTonino: true })).toBe('mezzo')
    // But the hold is not bought for nothing: `largo` leaves 2 blocks of
    // fishing and 2 hauls cannot fill 20, so the pair does not reach it.
    expect(pick({ ...PROFILES.pro, pairsWithTonino: true })).not.toBe('largo')
  })
})

describe('§5.16, the engine', () => {
  const ZONES: ZoneId[] = ['sotto_costa', 'mezzo', 'largo']
  const era2 = (): GameState => {
    const state = createCampaignState({ seed: 'probe', bot: 'greedy', years: 1 })
    state.era = 'e2'
    state.cash = 500
    return state
  }
  const pick = (state: GameState) =>
    chooseZone(
      {
        state,
        profile: PROFILES.greedy,
        rng: dayStreams('probe', 0).events,
        fleetRatio: 1,
        visibleTension: 1,
      },
      ZONES,
    )

  // §5.16 is titled "Engine and fuel (Era II+)". Installing one in Era I is not
  // a purchase a family can make, and the guide is not ambiguous about it.
  it('cannot be installed before Era II', () => {
    const state = createCampaignState({ seed: 'probe', bot: 'greedy', years: 1 })
    state.era = 'e1'
    state.cash = 500
    expect(installEngine(state)).toBeNull()
    expect(state.boat.hasEngine).toBe(false)
  })

  // §5.16: "Install cost 180 coins", careful 5 days HI −5, quick 2 days HI −10.
  it('prices the install and the two options against the boat history', () => {
    const state = era2()
    const done = installEngine(state, 'careful')!
    expect(done.coins).toBe(180)
    expect(done.days).toBe(5)
    expect(done.hiLoss).toBe(5)
    expect(state.cash).toBe(320)
    expect(state.boat.hasEngine).toBe(true)
    expect(state.boat.hi.rigging).toBe(95)
    // A fresh engine is whole, so §5.7.3's failure chance is 0.
    expect(state.boat.condition.engine).toBe(100)
  })

  it('trades rigging history for days on the quick install', () => {
    const state = era2()
    const done = installEngine(state, 'quick')!
    expect(done.days).toBe(2)
    expect(done.hiLoss).toBe(10)
    expect(state.boat.hi.rigging).toBe(90)
  })

  it('refuses a second engine and an install the family cannot spare', () => {
    const state = era2()
    expect(installEngine(state, 'careful')).not.toBeNull()
    expect(installEngine(state, 'careful')).toBeNull() // already fitted

    const poor = era2()
    poor.cash = 200
    expect(installEngine(poor, 'careful', 100)).toBeNull()
    expect(poor.boat.hasEngine).toBe(false)
  })

  // The point of the whole rule. At the sail rate largo is 3 out + 2 to fish +
  // 9 home = 14 blocks against a day of 8 (§5.1), so no filter that budgets
  // honestly will ever let a boat go there. §5.16's engine is 1 a unit, which
  // makes it 3 + 2 + 3 = 8, and the far ground becomes a choice.
  it('is what makes the far ground reachable at all', () => {
    const sailing = era2()
    const motored = era2()
    installEngine(motored, 'careful')

    expect(pick(sailing)).not.toBe('largo')
    expect(pick(motored)).toBe('largo')
  })

  // §5.16: "1 coin per block at sea with the engine running; the player may
  // sail instead when wind allows, to save fuel". The fuel is bought for the
  // return, which the forecast cannot vouch for, and not for the run out.
  it('buys fuel for the leg home and charges for it', () => {
    const state = era2()
    installEngine(state, 'careful')
    const view: BotView = {
      state,
      profile: PROFILES.greedy,
      rng: dayStreams('probe', 0).events,
      fleetRatio: 1,
      visibleTension: 1,
    }
    expect(fuelToBuy(view, 'sotto_costa')).toBe(1)
    expect(fuelToBuy(view, 'mezzo')).toBe(2)
    expect(fuelToBuy(view, 'largo')).toBe(3)

    // A boat with no engine sails, and buys nothing.
    const sailOnly = era2()
    expect(fuelToBuy({ ...view, state: sailOnly }, 'largo')).toBe(0)
  })

  // The fuel is money the household does not have, and §5.12.3 charges living
  // costs before the cambiali, so buying a crossing out of the note is a strike
  // waiting to happen. The cost has to be charged, not merely chosen.
  it('charges the fuel before the boat leaves', () => {
    const state = createCampaignState({ seed: 'probe', bot: 'greedy', years: 1 })
    state.cash = 100
    // 2 for provisions (§5.12.2) and 3 blocks of fuel at 1 (§5.16).
    expect(paySortieCosts(state, 'standard', 3)).toBe(5)
    expect(state.cash).toBe(95)
    // A sailing boat pays only the provisions.
    expect(paySortieCosts(state, 'standard')).toBe(2)
    expect(state.cash).toBe(93)
  })
})
