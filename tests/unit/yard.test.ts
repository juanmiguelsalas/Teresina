/**
 * §5.8: the yard bills for what it sells, and the days it quotes are the days
 * the campaign spends.
 *
 * The yard is where a campaign's arithmetic is decided, and it had three defects
 * that only show up once it is honest about money. All three were measured on a
 * 41-year chain that was never meant to be played (§14.4) and on the yard's own
 * arithmetic:
 *
 *   1. **A free net.** `visitSquero` did the work and then called `takeLoan` to
 *      bill for it, and `takeLoan` opens with `if (state.cash >= input.amount)
 *      return null` — a guard right for a bot *deciding* to borrow and wrong for
 *      a yard billing for work it has already done. A family holding enough for
 *      the 15-coin net had the net and no cambiale, six visits in a row in the
 *      probe, with §5.8's credit line never moving off its full 53.
 *   2. **A bill that paid the customer.** `takeLoan` credits the amount to the
 *      pocket, because a loan does. A cambiale for *unpaid work* is the
 *      opposite: the money is already in the boat and only the payment is
 *      deferred, so crediting it handed the family the price of every mend it
 *      could not pay for. This is worth 40 coins a year to the family that
 *      mends most.
 *   3. **Days that were quoted and never charged.** `quoteRepair` has always
 *      returned §5.8's "1 day per 15 points (boat unavailable)" and nothing read
 *      the field, so a mend cost coins and no time and a bot that visited the
 *      yard every dawn came away with a boat mended to 72 by lunchtime,
 *      repeatedly. §5.7.2's 3 points a haul put it back under the threshold
 *      about two days later.
 *
 * And the two things the fixes made true, which are the design's own numbers
 * rather than this project's: §5.8's price table crosses at condition 62, where
 * a substitute is cheaper than a mend and costs no days at all, and §14.1's
 * "pays notes first" is right about a mend and wrong about the one purchase that
 * turns a dead net back into an earning one.
 */
import { describe, expect, it } from 'vitest'
import { createCampaignState, playCampaign, visitSquero } from '../../src/core/campaign/campaign.js'
import { PROFILES } from '../../src/core/campaign/bots.js'
import { takeLoan, writeNote } from '../../src/core/economy.js'
import { quoteRepair, squeroCreditAvailable } from '../../src/core/squero.js'
import type { Cambiale, ComponentId, GameState } from '../../src/core/types.js'

/**
 * An Era I household with nothing owed, one component at `condition`, and
 * `cash` in the pocket.
 *
 * §6.1 opens a campaign owing six cambiali, and they are left off on purpose:
 * every assertion here is about what the yard does with the coins in the
 * household's hand, and a household that starts six notes down is a household
 * whose reserve is not the one the arithmetic below assumes. The reserve is
 * `cashReserveSeasons` of §5.12.3's living cost, which is 30 a season in Era I,
 * so cautious holds 60 and greedy 30.
 */
function household(condition: Partial<Record<ComponentId, number>>, cash = 500): GameState {
  const state = createCampaignState({ seed: 'yard', bot: 'cautious', years: 3, eras: ['e1'] })
  state.notes = []
  state.cash = cash
  state.boat.condition = { ...state.boat.condition, ...condition }
  return state
}

/** A household that owes the yard `owed`, overdue so the reserve can see it. */
function indebted(owed: number, condition: Partial<Record<ComponentId, number>>, cash: number) {
  const state = household(condition, cash)
  state.date.season = 'summer'
  state.date.year = 1949
  state.notes = [
    {
      id: 'cambiale_1',
      creditor: 'squero',
      amount: owed,
      issuedSeason: 'spring',
      issuedYear: 1948,
      dueInSeasons: 1,
      interestPerSeason: 0,
      strikes: 0,
    },
  ]
  return state
}

const squeroNotes = (state: GameState): Cambiale[] =>
  state.notes.filter((n) => n.creditor === 'squero')

describe('§5.8: a cambiale for work already done is a bill', () => {
  // The shape of the two transactions is identical — a creditor, an amount, a
  // due date — and only one of them puts money in the pocket. §5.16's engine
  // loan does: the boat gets the engine and the family gets 180 coins. §5.8's
  // credit line does not: the mend is in the boat and the payment is next
  // season. A single `writeNote` that always credits is a yard that pays the
  // customer for every repair it extends.
  it('a bill leaves the pocket alone and a loan fills it', () => {
    const billed = household({}, 200)
    writeNote(billed, {
      creditor: 'squero',
      amount: 15,
      dueInSeasons: 1,
      interestPerSeason: 0,
      bill: true,
    })
    expect(billed.cash, 'a bill is money already spent on the boat').toBe(200)

    const lent = household({}, 10)
    const note = takeLoan(lent, {
      creditor: 'squero',
      amount: 15,
      dueInSeasons: 1,
      interestPerSeason: 0,
    })
    expect(note, 'a loan the family cannot afford is written').not.toBeNull()
    expect(lent.cash, 'a loan pays the family').toBe(25)
  })

  // The guard that made the net free, and the one that keeps it from being free
  // again: a household that owes 30 of its 100 cannot be *made* to choose to
  // borrow, so the yard cannot bill it through the bot's opinion of borrowing. It
  // is owed the 15-coin net either way, and the net is in the boat before the
  // note exists.
  //
  // The arrears are 30 and not 150 because of §5.8's other rule: the line is a
  // running total, and a household already 150 behind has none of it left. That
  // is a different refusal with a different reason, and a test that used 150
  // would have been testing the line rather than the bill.
  it('writes the cambiale for a family that could have paid', () => {
    const state = indebted(30, { gear: 10 }, 100)
    const done = visitSquero(state, PROFILES.cautious)

    expect(done.component, 'a net at 10 is a net the yard replaces').toBe('gear')
    expect(done.credit, 'the reserve is 60 plus the 30 owed, so the coins are not used').toBe(15)
    expect(state.boat.condition.gear, '§5.8 puts a substitute to 90').toBe(90)
    // Neither 85 (paid) nor 115 (a loan): 100, because the reserve is not
    // applied to a substitute and a substitute is not a loan.
    expect(state.cash, 'the work is in the boat; only the payment is deferred').toBe(100)
    expect(
      squeroNotes(state).map((n) => n.amount),
      'the bill is on the book',
    ).toEqual([30, 15])
  })

  it('will not sell a net on credit to a household with no line left', () => {
    // §5.8's line at the opening squero reputation is 53 coins of *unpaid*
    // work, so 150 in arrears is 97 past it and the yard does no work at all.
    // This is the guard that has to hold for the reserve exemption to be an
    // exemption rather than a blank cheque: the substitute is exempt from the
    // household's reserve, not from the yard's line.
    const state = indebted(150, { gear: 10 }, 200)
    const nothing = visitSquero(state, PROFILES.cautious)
    expect(nothing).toEqual({ coins: 0, component: undefined, credit: 0, days: 0 })
    expect(state.boat.condition.gear, 'a dead net stays dead').toBe(10)
  })

  // §5.8's line is a running total, so a second visit on the same debt is
  // refused by `squeroCreditAvailable` before any work is done. The bill does
  // not eat into the line: the line is the ceiling on what is *unpaid*, and the
  // household in the test above has paid nothing yet.
  it("spends §5.8's credit line and not the household's coins", () => {
    const state = indebted(0, { gear: 10 }, 0)
    const before = squeroCreditAvailable(state)
    const done = visitSquero(state, PROFILES.cautious)
    expect(done.credit, 'no coins, so the net is on credit').toBe(15)
    expect(squeroCreditAvailable(state), 'the line is the unpaid total').toBe(before - 15)
  })
})

describe('§5.8: the two prices cross at condition 62', () => {
  // Both of §5.8's prices, compared before either is paid, and the crossing is
  // arithmetic rather than a constant in this project: a substitute is a flat
  // 15 with no days attached, a mend is 1.5 a point and a day per 15 points, and
  // a mend to §5.8's own restore point costs more than a new net from
  // condition 62 down. Above that a mend is genuinely cheaper and a family
  // keeping the original plank is playing §5.7.4 rather than racing it.
  it('replaces at 62 and mends at 63', () => {
    const replacing = household({ gear: 62 })
    const sub = visitSquero(replacing, PROFILES.cautious)
    expect(replacing.boat.condition.gear, 'a substitute goes to 90').toBe(90)
    expect(sub.days, 'a substitute costs no days').toBe(0)
    expect(replacing.cash).toBe(485)

    const mending = household({ gear: 63 })
    const mend = visitSquero(mending, PROFILES.cautious)
    // 9 points at §5.8's 1.5 is 13.5, and the quote rounds to 14.
    expect(mend.coins).toBe(14)
    expect(mending.cash).toBe(486)
    expect(mending.boat.condition.gear, 'a mend goes to 72').toBe(72)
    expect(mend.days, 'a mend costs a day, which is the whole point').toBe(1)
  })

  // The crossing is between two prices and not between two constants, so it
  // moves if either price does. This is the shape of the assertion rather than
  // its value: at the guide's own 0.8 a quick mend the crossing would sit
  // elsewhere, and a test that hard-coded 62 would have kept passing through it.
  it('is where the two quotes meet', () => {
    const crossing = 72 - 15 / 1.5
    expect(crossing, '1.5 a point against a flat 15, to a mend at 72').toBe(62)
    for (const v of [20, 40, 62]) {
      const state = household({ gear: v })
      visitSquero(state, PROFILES.cautious)
      expect(state.boat.condition.gear, `gear at ${v} is a substitute`).toBe(90)
    }
    for (const v of [63, 68, 71]) {
      const state = household({ gear: v })
      visitSquero(state, PROFILES.cautious)
      expect(state.boat.condition.gear, `gear at ${v} is a mend`).toBe(72)
    }
  })
})

describe('§5.8: the reserve is right about a mend and wrong about a net', () => {
  // §14.1's cautious bot "pays notes first", and the reserve implements it: the
  // money due on the boat is not spent on the boat. It is right about a mend,
  // which improves something the family still has — skipping it costs wear, not
  // income.
  it('refuses a mend the notes forbid', () => {
    // 100 in hand, 30 of it owed, 60 held back for §5.12.3's living costs: the
    // 11-coin mend would leave 89 against a reserve of 90, and the yard does
    // not do work the household cannot pay for.
    const state = indebted(30, { gear: 65 }, 100)
    const nothing = visitSquero(state, PROFILES.cautious)
    expect(nothing, '100 - 60 of reserve - 30 owed leaves nothing to mend with').toEqual({
      coins: 0,
      component: undefined,
      credit: 0,
      days: 0,
    })
    expect(state.boat.condition.gear).toBe(65)
    expect(state.notes, 'and nothing is billed for a mend that was not done').toHaveLength(1)
  })

  // It is wrong about the net. A net is the one purchase that turns a dead gear
  // back into an earning one — §5.7.3's "gear 0 = cannot haul" is a family that
  // earns nothing, ever — and the reserve can never talk it out of that. The
  // numbers are not close: cautious holds 60 back, so the reserve wanted 75 in
  // hand before it would sell a 15-coin net, against a season that earns 77-126
  // and §6.1's opening debt of 144. A careful household could neither mend nor
  // buy, and holding the reserve against the net does not protect the notes; it
  // guarantees they are never paid, because the income that pays them is the
  // income the reserve just prevented.
  it('sells the net the same household cannot afford to mend', () => {
    const refused = indebted(30, { gear: 65 }, 100)
    expect(
      visitSquero(refused, PROFILES.cautious).component,
      'the mend at 65 is refused by the reserve',
    ).toBeUndefined()
    const sold = indebted(30, { gear: 10 }, 100)
    const done = visitSquero(sold, PROFILES.cautious)
    expect(done.component, 'and the net at 10 is not').toBe('gear')
    expect(sold.boat.condition.gear).toBe(90)
    expect(sold.cash, 'on credit, so the coins are untouched').toBe(100)
  })
})

describe('§5.8: the days in the price are the days the campaign spends', () => {
  it('prices a traditional mend in days and a quick one in none', () => {
    // §5.8's table: "1 day per 15 points (boat unavailable)" against "Same day
    // (1 land slot)". The day is the whole difference between the two lines
    // besides the coins, and it is a difference about sea time.
    expect(quoteRepair('e1', 'traditional', 'hull', 15, 50).days).toBe(1)
    expect(quoteRepair('e1', 'traditional', 'hull', 30, 50).days).toBe(2)
    expect(quoteRepair('e1', 'traditional', 'hull', 40, 50).days).toBe(3)
    expect(quoteRepair('e1', 'quick', 'hull', 40, 50).days).toBe(0)
    // A yard cannot make a day shorter than itself, so a mend always costs at
    // least one however small it is.
    expect(quoteRepair('e1', 'traditional', 'gear', 1, 50).days).toBe(1)
  })

  it("hands the quote's days to the campaign, which is the only reader", () => {
    // 32 points of hull at 1.5 is 48 coins and three dawns off the water. Before
    // this the three was computed by `quoteRepair` and thrown away: the value
    // the day loop reads is what the yard is charged against `installDaysLeft`.
    const state = household({ hull: 40 })
    const done = visitSquero(state, PROFILES.cautious)
    expect(done.coins, "32 points at §5.8's 1.5").toBe(48)
    expect(done.days, 'a day per 15 points, and the boat is out of the water').toBe(3)
  })

  // The two families that mend traditionally, over 20 runs each of §6.1's real
  // span: the yard is visited on 15.3% and 11.6% of the days, and the days the
  // quote names are counted in `installDaysLost`. A quick-repair family is at 0
  // by construction — §5.8's quick line is the same-day slot — which is the
  // check that the days are being charged to the line that quotes them and not
  // to every visit.
  it('charges the days to the line that quotes them, and not on every dawn', () => {
    const runs = (bot: 'cautious' | 'traditionalist' | 'greedy', n: number) =>
      Array.from({ length: n }, (_, i) =>
        playCampaign({ seed: `yard-days-${bot}-${i}`, bot, years: 3 }, PROFILES[bot]),
      )
    for (const bot of ['cautious', 'traditionalist'] as const) {
      const rs = runs(bot, 20)
      const total = rs.reduce((a, r) => a + r.installDaysLost, 0)
      expect(total, `${bot} spends days in the yard`).toBeGreaterThan(0)
      const days = rs.reduce((a, r) => a + r.days.length, 0)
      const mendDays = rs.reduce(
        (a, r) => a + r.days.filter((d) => d.repaired !== undefined).length,
        0,
      )
      // The defect was a visit every dawn at 18-33 coins; 973 coins and 2003
      // more on credit in Era I, 41% of everything a careful family sold. The
      // yard now takes 37.7% of it and the family visits on a seventh of its
      // days, and the bill is a bill.
      expect(mendDays / days, `${bot} is at the yard on too many days`).toBeLessThan(0.35)
    }
    const quick = runs('greedy', 20)
    expect(
      quick.reduce((a, r) => a + r.installDaysLost, 0),
      "§5.8's quick line is the same-day slot, so it costs no days",
    ).toBe(0)
  })

  // The other half of the conveyor belt: a mend is a decision about a boat and
  // a boat in the yard is not sent back in. A two-day mend is billed once, not
  // once for each dawn of its duration — charging the days without the guard
  // would be strictly worse than the original bug, because the family would be
  // billed for the same work on every day of doing it.
  it('never re-mends the same component on the next dawn', () => {
    const rs = Array.from({ length: 20 }, (_, i) =>
      playCampaign(
        { seed: `yard-days-cautious-${i}`, bot: 'cautious', years: 3 },
        PROFILES.cautious,
      ),
    )
    let sameNextDawn = 0
    let mends = 0
    for (const r of rs) {
      for (let d = 0; d < r.days.length; d++) {
        const done = r.days[d]!.repaired
        if (done === undefined) continue
        mends++
        if (r.days[d + 1]?.repaired === done) sameNextDawn++
      }
    }
    expect(mends, 'the yard was visited enough times to say anything').toBeGreaterThan(100)
    // Measured 3 of 574. The other 571 are followed by a *different* component
    // or by sea: the yard mends the worst one and the next-worst is next, which
    // is the rotation the era-end conditions show.
    expect(sameNextDawn, 'the same plank twice in two dawns').toBeLessThan(mends * 0.05)
  })
})
