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
  ERA1_CONDITIONAL_EVENTS,
  ERA1_EVENTS,
  RANDOM_EVENT_CHANCE,
  applyChoice,
  eligibleConditionalEvents,
  eligibleEvents,
  eventConditionMet,
  pickChoice,
  randomLandEvents,
} from '../../src/core/events/engine.js'
import {
  collectToninoLoan,
  createCampaignState,
  paySortieCosts,
  playCampaign,
} from '../../src/core/campaign/campaign.js'
import { PROFILES } from '../../src/core/campaign/bots.js'
import { HIRED_SAILOR_PER_SORTIE, TONINO_REPAY_CHANCE } from '../../src/core/balance.js'
import type { GameEvent } from '../../src/core/events/engine.js'
import type { CampaignResult } from '../../src/core/campaign/campaign.js'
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
    // campaign's winter is 4 days: Dec(1) / Jan(2) / Feb(3–4). February's two
    // playable days split the real month between them, so the 9th falls on the
    // first of them; the season alone is no longer enough to fire the fair.
    const s = state()
    s.date = { year: 1948, season: 'summer', day: 1 }
    expect(eligibleEvents(s, 'land')).not.toContainEqual(expect.objectContaining({ id: fair.id }))
    s.date = { year: 1948, season: 'winter', day: 2 }
    expect(eligibleEvents(s, 'land')).not.toContainEqual(expect.objectContaining({ id: fair.id }))
    s.date = { year: 1948, season: 'winter', day: 3 }
    expect(eligibleEvents(s, 'land')).toContainEqual(expect.objectContaining({ id: fair.id }))
    // The day of the month is honoured, not only the season: the 9th does not
    // spill over onto February's other playable day.
    s.date = { year: 1948, season: 'winter', day: 4 }
    expect(eligibleEvents(s, 'land')).not.toContainEqual(expect.objectContaining({ id: fair.id }))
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

describe('§5.15.2: conditional events, in priority order in data', () => {
  it('carries the guide’s conditional lines at their own numbers', () => {
    const celebrate = ERA1_CONDITIONAL_EVENTS.find((e) => e.id === 'e1_first_good_catch')!
    const round = celebrate.choices.find((c) => c.id === 'celebrate_at_the_osteria')!
    expect(round.cost).toEqual({ cash: 3 })
    expect(round.effects).toContainEqual({ kind: 'rep', faction: 'fleet', delta: 5 })
    expect(celebrate.choices.find((c) => c.id === 'save_it')!.effects).toContainEqual({
      kind: 'morale',
      delta: 2,
    })
    const berto = ERA1_CONDITIONAL_EVENTS.find((e) => e.id === 'e1_lost_gear_owner')!
    expect(berto.choices.find((c) => c.id === 'return_it_to_old_berto')!.effects).toContainEqual({
      kind: 'knowledge',
      add: 'sole_whisperer',
    })
    expect(berto.choices.find((c) => c.id === 'sell_it')!.effects).toContainEqual({
      kind: 'cash',
      delta: 4,
    })
  })

  it('fires the first matching entry and no other', () => {
    const s = state()
    s.date = { year: 1948, season: 'summer', day: 2 }
    // A winter land day with no haul-out booked meets only the reminder.
    s.date = { year: 1948, season: 'winter', day: 2 }
    s.flags.winterHaulOut = false
    const eligible = eligibleConditionalEvents(s, 'land')
    expect(eligible).toHaveLength(1)
    expect(eligible[0]!.id).toBe('e1_haul_out_reminder')
    // The reminder is informational and its choice logs; the day is the
    // occurrence, so the next winter land day does not remind again.
    applyChoice(s, eligible[0]!, eligible[0]!.choices[0]!, [])
    expect(eligibleConditionalEvents(s, 'land')).toHaveLength(0)
  })

  it('fires first_good_catch on a big first sale, once, and prices the round', () => {
    const s = state()
    s.date = { year: 1948, season: 'spring', day: 3 }
    // No sale yet: the catch is still in the water.
    expect(eligibleConditionalEvents(s, 'land')).toHaveLength(0)
    s.flags.sortiesSailed = 1
    s.flags.lastSaleCoins = 29
    expect(eligibleConditionalEvents(s, 'land')).toHaveLength(0)
    s.flags.lastSaleCoins = 30
    const [first] = eligibleConditionalEvents(s, 'land')
    expect(first!.id).toBe('e1_first_good_catch')
    s.cash = 10
    applyChoice(
      s,
      first!,
      pickChoice(first!, s, (c) => c.id === 'celebrate_at_the_osteria'),
      [],
    )
    expect(s.cash).toBe(7)
    expect(s.reputation.fleet).toBe(55)
    // `once` means once: the second good sale is not a first good catch.
    s.flags.lastSaleCoins = 40
    expect(eligibleConditionalEvents(s, 'land')).toHaveLength(0)
  })

  it('runs the Tonino pair through leaving and reconciling', () => {
    const s = state()
    s.date = { year: 1948, season: 'autumn', day: 1 }
    s.partnership = 19
    const [leaves] = eligibleConditionalEvents(s, 'land')
    expect(leaves!.id).toBe('e1_tonino_leaves')
    applyChoice(s, leaves!, leaves!.choices[0]!, [])
    expect(s.flags.toninoLeft).toBe(true)
    // Below 30 the reconciliation is not on offer; the memory of the
    // break-up is what puts it there once the visits have earned it.
    expect(eligibleConditionalEvents(s, 'land')).toHaveLength(0)
    s.partnership = 30
    const [reconcile] = eligibleConditionalEvents(s, 'land')
    expect(reconcile!.id).toBe('e1_tonino_reconcile')
    applyChoice(s, reconcile!, reconcile!.choices[0]!, [])
    expect(s.partnership).toBe(45)
    expect(s.flags.toninoLeft).toBe(false)
    expect(eligibleConditionalEvents(s, 'land')).toHaveLength(0)
  })

  it('adds knowledge the handover can pass on', () => {
    const s = state()
    s.flags.lostGearHauled = true
    const [gear] = eligibleConditionalEvents(s, 'evening')
    expect(gear!.id).toBe('e1_lost_gear_owner')
    expect(eligibleConditionalEvents(s, 'land')).toHaveLength(0)
    applyChoice(
      s,
      gear!,
      pickChoice(gear!, s, (c) => c.id === 'return_it_to_old_berto'),
      [],
    )
    expect(s.knowledge.owner).toContain('sole_whisperer')
    // Idempotent even where the table is not: the owner list holds one copy.
    expect(s.knowledge.owner.filter((k) => k === 'sole_whisperer')).toHaveLength(1)
  })

  it('keeps sleeping while nothing sets the confusion or the salvage flag', () => {
    const s = state()
    // The sail editor (M4) and the sea loop do not write these yet; the
    // events exist so that when they do, the table is already the writer.
    expect(eligibleConditionalEvents(s, 'land')).toHaveLength(0)
    expect(eligibleConditionalEvents(s, 'evening')).toHaveLength(0)
    s.flags.sailConfused = true
    expect(eligibleConditionalEvents(s, 'land')[0]!.id).toBe('e1_mistaken_sail')
  })
})

describe('§9.4: the two randoms that needed a system to sit on', () => {
  it('carries the loan as the guide wrote it, both halves', () => {
    const loan = byId('e1_tonino_loan')
    expect(loan.kind).toBe('random')
    expect(loan.trigger.date?.season).toBe('autumn')
    const lend = loan.choices.find((c) => c.id === 'lend')!
    expect(lend.cost).toEqual({ cash: 20 })
    expect(lend.effects).toContainEqual({ kind: 'partnership', delta: 5 })
    // The 20 is written twice on purpose: the coins that leave and the coins
    // that come back are the two halves of one line, and the settlement repays
    // the flag. What is NOT in the table is the chance, which is a rule.
    expect(lend.effects).toContainEqual({ kind: 'flag', key: 'toninoOwed', value: 20 })
    const refuse = loan.choices.find((c) => c.id === 'refuse')!
    expect(refuse.effects).toContainEqual({ kind: 'partnership', delta: -5 })
    expect(TONINO_REPAY_CHANCE).toBe(0.8)
  })

  it('lends the 20, records what is owed, and remembers the autumn', () => {
    const s = state()
    s.date = { year: 1948, season: 'autumn', day: 2 }
    s.cash = 30
    s.partnership = 40
    const loan = byId('e1_tonino_loan')
    const pool = randomLandEvents(s, { chance: () => true })
    expect(pool.map((e) => e.id)).toEqual(['e1_tonino_loan'])
    applyChoice(
      s,
      loan,
      pickChoice(loan, s, (c) => c.id === 'lend'),
      [],
    )
    expect(s.cash).toBe(10)
    expect(s.partnership).toBe(45)
    expect(s.flags.toninoOwed).toBe(20)
    // The pool is season-scoped and `once: false`, so this autumn is spent and
    // next autumn's ask is a new occurrence.
    s.date = { year: 1948, season: 'autumn', day: 3 }
    expect(randomLandEvents(s, { chance: () => true })).toHaveLength(0)
    s.date = { year: 1949, season: 'autumn', day: 1 }
    expect(randomLandEvents(s, { chance: () => true })).toHaveLength(1)
  })

  it('does not lend money the family has not got', () => {
    const s = state()
    s.date = { year: 1948, season: 'autumn', day: 2 }
    s.cash = 19
    s.partnership = 40
    const loan = byId('e1_tonino_loan')
    applyChoice(
      s,
      loan,
      pickChoice(loan, s, (c) => c.id === 'lend'),
      [],
    )
    expect(s.cash).toBe(19)
    expect(s.partnership).toBe(40)
    expect(s.flags.toninoOwed).toBeUndefined()
    // The ask still happened: the occurrence is remembered either way, so the
    // family is not offered the same loan twice in the season.
    const fired = s.flags.eventsFired as Record<string, number>
    expect(fired['e1_tonino_loan:1948:autumn']).toBe(1)
  })

  it('settles the loan at the season turn, or does not', () => {
    const tally = { toninoLoans: 0, toninoLoansRepaid: 0 }
    const s = state()
    s.cash = 0
    s.flags.toninoOwed = 20
    collectToninoLoan(s, { chance: () => true }, tally)
    expect(s.cash).toBe(20)
    expect(s.flags.toninoOwed).toBeUndefined()
    expect(tally).toEqual({ toninoLoans: 1, toninoLoansRepaid: 1 })
    expect(s.log.at(-1)?.templateKey).toBe('log.event.e1_tonino_loan_repaid')
    // Once, and only once: the flag is gone, so a second settlement is not a
    // second loan. A book that paid the same note twice would be a bug that
    // reads as generosity.
    collectToninoLoan(s, { chance: () => true }, tally)
    expect(s.cash).toBe(20)
    expect(tally.toninoLoans).toBe(1)

    const missed = state()
    missed.cash = 5
    missed.flags.toninoOwed = 20
    collectToninoLoan(missed, { chance: () => false }, tally)
    expect(missed.cash).toBe(5)
    expect(missed.log.at(-1)?.templateKey).toBe('log.event.e1_tonino_loan_unpaid')
    expect(tally).toEqual({ toninoLoans: 2, toninoLoansRepaid: 1 })
  })

  it('hires Remo into the crew and pays him the guide’s 4 a sortie', () => {
    const s = state()
    s.date = { year: 1948, season: 'spring', day: 2 }
    const remo = byId('e1_remo_asks_work')
    expect(remo.trigger.date?.season).toBe('spring')
    const before = s.family.crew
    applyChoice(
      s,
      remo,
      pickChoice(remo, s, (c) => c.id === 'hire_remo'),
      [],
    )
    // §5.3.5's pool is 4 + 2 a crew, so a hand is stamina before it is money.
    expect(s.family.crew).toEqual([...before, 'remo'])
    // Idempotent, like knowledge: hiring him twice does not sail with him
    // twice, and the wage is not doubled either.
    applyChoice(
      s,
      remo,
      pickChoice(remo, s, (c) => c.id === 'hire_remo'),
      [],
    )
    expect(s.family.crew).toEqual([...before, 'remo'])

    // The wage: 2 of provisions plus 4 of Remo. `hiredSailorPerSortie` had a
    // row in balance.json from the start and no reader; this is it.
    s.cash = 100
    expect(paySortieCosts(s, 'standard')).toBe(2 + HIRED_SAILOR_PER_SORTIE.e1)
    expect(s.cash).toBe(100 - 2 - HIRED_SAILOR_PER_SORTIE.e1)
    // §5.10's partner sails for a share of the hold, not a wage, and the family
    // sails for the family's share: a roster of four is one wage.
    expect(paySortieCosts(s, 'standard', 0, ['bepi', 'nina', 'remo', 'tonino'])).toBe(
      2 + HIRED_SAILOR_PER_SORTIE.e1,
    )
    // A boat that hires nobody pays the provisions and nothing else.
    const uncrewed = state()
    uncrewed.cash = 10
    expect(paySortieCosts(uncrewed, 'standard')).toBe(2)
  })

  it('asks again next spring, and never before', () => {
    const s = state()
    s.date = { year: 1948, season: 'spring', day: 1 }
    const remo = byId('e1_remo_asks_work')
    expect(randomLandEvents(s, { chance: () => true }).map((e) => e.id)).toEqual([remo.id])
    // "Not now (he asks again next season)": no effect at all, and the memory
    // of this spring is what puts him back on the quay next spring.
    applyChoice(
      s,
      remo,
      pickChoice(remo, s, (c) => c.id === 'not_now'),
      [],
    )
    expect(s.family.crew).not.toContain('remo')
    s.date = { year: 1948, season: 'spring', day: 4 }
    expect(randomLandEvents(s, { chance: () => true })).toHaveLength(0)
    s.date = { year: 1949, season: 'spring', day: 1 }
    expect(randomLandEvents(s, { chance: () => true })).toHaveLength(1)
    // Winter is neither of them: the pool for a season with no entry is empty.
    s.date = { year: 1949, season: 'winter', day: 1 }
    expect(randomLandEvents(s, { chance: () => true })).toHaveLength(0)
  })
})

describe('§5.15.2: the table reaches the campaign, not only the engine', () => {
  // The engine tests above hand it a state and a roll. These play the thing:
  // three years of Era I with the guide's own bots, which is the only way to
  // see that the two new events fire on their own seasons, that they fire on
  // the 30% draw rather than on the calendar, and that the characters take the
  // sides `botPrefers` gives them.
  //
  // The seeds are chosen, not sampled. A random land event fires on 30% of
  // land days, and the greedy family has about one land day a spring, so
  // Remo's ask lands in roughly one campaign in five and Tonino's in roughly
  // one in three - a test that demanded any six seeds produce both would be
  // testing the dice. These six are the ones where both fire, so the test can
  // say what happened instead of whether anything did.
  const fired = (r: CampaignResult, id: string): string[] =>
    r.days.filter((d) => d.eventFired?.includes(id)).map((d) => d.eventFired!)
  const eraI = (bot: 'cautious' | 'greedy', seed: string): CampaignResult =>
    playCampaign({ seed, bot, years: 3 }, PROFILES[bot])
  const SEEDS = ['probe-7', 'probe-10', 'probe-12', 'probe-19', 'probe-21', 'probe-28']

  it('plays the loan for the greedy family and refuses it for the careful one', () => {
    const greedy = SEEDS.map((s) => eraI('greedy', s))
    const cautious = SEEDS.map((s) => eraI('cautious', `${s}-cautious`))
    const greedyChoices = greedy.flatMap((r) => fired(r, 'e1_tonino_loan'))
    expect(greedyChoices.length).toBeGreaterThan(0)
    // `runRandomEvent` records id:choice, which is what tells a fired event
    // from a chosen one. A bare id here would mean the date path took the day.
    for (const choice of greedyChoices) {
      expect(choice).toBe('e1_tonino_loan:lend')
    }
    for (const choice of cautious.flatMap((r) => fired(r, 'e1_tonino_loan'))) {
      expect(choice).toBe('e1_tonino_loan:refuse')
    }
    // A refusal is a refusal: nothing is owed and nothing is collected.
    expect(cautious.reduce((n, r) => n + r.toninoLoans, 0)).toBe(0)
    const lent = greedy.reduce((n, r) => n + r.toninoLoans, 0)
    const repaid = greedy.reduce((n, r) => n + r.toninoLoansRepaid, 0)
    expect(lent).toBeGreaterThan(0)
    // A run that repaid more often than it lent is a counter that does not
    // mean what it says - the settlement collects a flag, it does not invent
    // one, and the flag is only written by a lend the family could afford.
    expect(repaid).toBeLessThanOrEqual(lent)
  })

  it('hires Remo in spring, and the careful family does not', () => {
    const greedy = SEEDS.map((s) => eraI('greedy', s))
    const cautious = SEEDS.map((s) => eraI('cautious', `${s}-cautious`))
    const hired = greedy.filter((r) => fired(r, 'e1_remo_asks_work').length > 0)
    expect(hired.length).toBeGreaterThan(0)
    for (const run of hired) {
      for (const choice of fired(run, 'e1_remo_asks_work')) {
        expect(choice).toBe('e1_remo_asks_work:hire_remo')
        const day = run.days.find((d) => d.eventFired === choice)!
        expect(day.date.season).toBe('spring')
      }
      // The hire is a roster change and it lasts - §5.3.5's pool is 4 + 2 a
      // crew and `paySortieCosts` charges the wage from the day after - until
      // §9.4's `e1_remo_leaves` takes it back off in 1956, which is inside a
      // played Era I now. So the roster at the era's end is "aboard unless he
      // left", and both readings are the design.
      const gone = fired(run, 'e1_remo_leaves').length > 0
      expect(run.finalCrew).toContain(gone ? 'bepi' : 'remo')
      if (gone) expect(run.finalCrew).not.toContain('remo')
    }
    for (const run of cautious) {
      expect(run.finalCrew).not.toContain('remo')
      for (const choice of fired(run, 'e1_remo_asks_work')) {
        expect(choice).toBe('e1_remo_asks_work:not_now')
      }
    }
  })
})

describe('§9.4: e1_remo_leaves, and the wage that stops with it', () => {
  const hire = (s: GameState): void => {
    s.date = { year: 1948, season: 'spring', day: 2 }
    const remo = byId('e1_remo_asks_work')
    applyChoice(
      s,
      remo,
      pickChoice(remo, s, (c) => c.id === 'hire_remo'),
      [],
    )
  }
  // Ids, never a count: the spring pool holds `e1_remo_asks_work` too (§9.4's
  // catalog row is "Random, spring" with no year), so what a draw returns in
  // 1956 is a list of two and the question is which of them is in it.
  const drawn = (s: GameState, pass = true): string[] =>
    randomLandEvents(s, { chance: () => pass }).map((e) => e.id)
  const fired = (r: CampaignResult, id: string): string[] =>
    r.days.filter((d) => d.eventFired?.includes(id)).map((d) => d.eventFired!)

  it("carries §9.4's own line, dated where the guide dates it", () => {
    const leaves = byId('e1_remo_leaves')
    expect(leaves.kind).toBe('random')
    // "Random, 1956" - §6.1's 1956 chapter table puts it in that spring's pool.
    expect(leaves.trigger.date).toEqual({ year: 1956, season: 'spring' })
    expect(leaves.once).toBe(true)
    // No choices in the catalog row, so the single option IS the event, the way
    // the haul-out reminder and the Tonino break-up are.
    expect(leaves.choices).toHaveLength(1)
    expect(leaves.choices[0]!.effects).toContainEqual({
      kind: 'crew',
      id: 'remo',
      mode: 'leave',
    })
  })

  it('takes him off the roster and off the payroll in one apply', () => {
    const s = state()
    hire(s)
    expect(s.family.crew).toEqual(['bepi', 'nina', 'remo'])
    expect(s.flags.hiredCrew).toEqual(['remo'])
    s.cash = 100
    expect(paySortieCosts(s, 'standard')).toBe(2 + HIRED_SAILOR_PER_SORTIE.e1)

    // §9.4's "crew −1" is two lists in one effect: a man who is no longer on
    // the boat is not still owed 4 a sortie. Doing only half of it would be
    // free labour or a wage for a ghost, and neither shows up on the roster.
    const leaves = byId('e1_remo_leaves')
    s.date = { year: 1956, season: 'spring', day: 1 }
    applyChoice(s, leaves, pickChoice(leaves, s), [])
    expect(s.family.crew).toEqual(['bepi', 'nina'])
    expect(s.flags.hiredCrew).toEqual([])
    expect(paySortieCosts(s, 'standard')).toBe(2)
    // Idempotent, like the hire: leaving twice is still leaving.
    applyChoice(s, leaves, pickChoice(leaves, s), [])
    expect(s.family.crew).toEqual(['bepi', 'nina'])
    expect(s.flags.hiredCrew).toEqual([])
  })

  it('is about a man the family hired, and nobody else', () => {
    // The condition is the whole reason the row can sit in the table: a boat
    // that never took him on has nothing to lose.
    const s = state()
    s.date = { year: 1956, season: 'spring', day: 1 }
    expect(drawn(s)).not.toContain('e1_remo_leaves')
    hire(s)
    s.date = { year: 1956, season: 'spring', day: 1 }
    expect(drawn(s)).toContain('e1_remo_leaves')
    // The draw is still §5.15.2's 30% draw: a condition is the reason an event
    // is allowed to fire, not a promise that it does.
    expect(drawn(s, false)).toHaveLength(0)
    // And once: he is gone, and the day he went on is not a second leaving.
    applyChoice(s, byId('e1_remo_leaves'), pickChoice(byId('e1_remo_leaves'), s), [])
    s.date = { year: 1956, season: 'spring', day: 3 }
    expect(drawn(s)).not.toContain('e1_remo_leaves')
    // Nor is the ask back in the pool the same spring: §9.4 has both a hire and
    // a leaving for this man, and a man who has left is not a man who is
    // looking for work. His tombstone is what says so — see the test below.
    expect(drawn(s)).not.toContain('e1_remo_asks_work')
  })

  it('is reached by a played Era I, and ends the wage when it fires', () => {
    // `eras.e1` now plays §6.1's chapter-years - 1948, 1952, 1956 - and §4.6
    // auto-simulates the gaps, so the 1956 draw is no longer past the end of
    // the era. This is the test that replaces the one that used to pin the row
    // as sleeping: same seed family, opposite assertion, and now it also
    // checks the two halves are a sequence - hired in 1948, gone in 1956, off
    // the roster at the end.
    const run = playCampaign(
      { seed: 'probe-2', bot: 'traditionalist', years: 3 },
      PROFILES.traditionalist,
    )
    const hires = fired(run, 'e1_remo_asks_work')
    const leavings = fired(run, 'e1_remo_leaves')
    expect(hires).toEqual(['e1_remo_asks_work:hire_remo'])
    expect(leavings).toEqual(['e1_remo_leaves:he_goes'])
    const leaving = run.days.find((d) => d.eventFired === 'e1_remo_leaves:he_goes')!
    expect(leaving.date).toEqual({ year: 1956, season: 'spring', day: leaving.date.day })
    // The leaving is on a real day, not an auto-simmed one: 1956 is a chapter
    // year, which is the whole point of the calendar change.
    expect(leaving.autoSimmed).toBe(false)
    expect(run.finalCrew).not.toContain('remo')
    // And the run is an era long: §4.6 auto-simulated 1949-1951 and 1953-1955
    // between the chapter-years, so the leaving in the last chapter-year is the
    // end of the era rather than a day three years in.
    expect(run.interludes.map((i) => [i.from, i.to])).toEqual([
      [1949, 1951],
      [1953, 1955],
    ])
  })

  it('is not offered again after he has gone', () => {
    // The tombstone is what the `crewLeft` condition reads, so a man who left
    // is not a man looking for work - and a man who was never hired is still
    // in the pool every spring of every chapter-year.
    const s = state()
    hire(s)
    s.date = { year: 1956, season: 'spring', day: 1 }
    applyChoice(s, byId('e1_remo_leaves'), pickChoice(byId('e1_remo_leaves'), s), [])
    expect(s.flags.crewLeft).toEqual(['remo'])
    for (const year of [1956, 1957]) {
      for (const season of ['spring', 'summer', 'autumn', 'winter'] as const) {
        s.date = { year, season, day: 1 }
        expect(drawn(s)).not.toContain('e1_remo_asks_work')
        expect(drawn(s)).not.toContain('e1_remo_leaves')
      }
    }
    // A family that never took him on has no tombstone, so the ask stays where
    // §9.4's catalog row put it: Random, spring, no year.
    const other = state()
    for (const year of [1948, 1952, 1956]) {
      other.date = { year, season: 'spring', day: 1 }
      expect(drawn(other)).toContain('e1_remo_asks_work')
      other.date = { year, season: 'autumn', day: 1 }
      expect(drawn(other)).not.toContain('e1_remo_asks_work')
    }
    other.date = { year: 1956, season: 'spring', day: 1 }
    expect(drawn(other)).not.toContain('e1_remo_leaves')
  })
})
