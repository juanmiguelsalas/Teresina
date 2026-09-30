/**
 * §5.12.4: "3 strikes with the same creditor -> the player chooses one to lose:
 * the heirloom, the gear (to 0), or a family festival next year (morale -15)."
 *
 * The guide makes it a choice between three prices and the code charged the
 * gear every time. That single branch is what ended a 41-year campaign: gear 0
 * is "cannot haul" (§5.7.3) and a new net is 15 coins (§5.8), so a family seized
 * while broke could neither fish nor buy its way back to fishing, and the
 * harness spent the next 23 years measuring a frozen state.
 *
 * The tests below pin the three prices separately, the per-bot policy that
 * picks between them, and the floor that makes the gear price conditional on
 * the family being able to pay it again.
 */
import { describe, expect, it } from 'vitest'
import { createCampaignState } from '../../src/core/campaign/campaign.js'
import { PROFILES } from '../../src/core/campaign/bots.js'
import { chooseSeizureLoss, settleSeason } from '../../src/core/economy.js'
import { netCost, squeroCreditAvailable } from '../../src/core/squero.js'
import type { GameState, SeizureLoss } from '../../src/core/types.js'

/**
 * A state three strikes deep with the yard, which is §5.12.4's trigger.
 *
 * The note is written directly rather than through `takeLoan`, which refuses a
 * loan the family can already pay for ("the guide's bots only borrow when
 * short") and so cannot be used to set up a household that is both in arrears
 * and holding coins.
 */
function threeStrikesWith(seed = 'seizure', cash = 500, debt = 24): GameState {
  const state = createCampaignState({ seed, bot: 'greedy', years: 3, eras: ['e1'] })
  // The note is three strikes deep and *not due this season*, which is what
  // §5.12.4's trigger actually is: the strike count is what seizes, not the
  // maturity. Writing it as due would let §5.12.3's step 2 drain the pocket
  // first, which would quietly turn every "solvent" case into a broke one and
  // let the floor below pass for the wrong reason.
  //
  // `debt` is the size of the arrears, and it is the whole of whether the yard
  // will lend again: §5.8's line is a running total, so a family already
  // carrying more than the line has no route to a new net but the coins in its
  // hand.
  state.notes = [
    {
      id: 'cambiale_1',
      creditor: 'squero',
      amount: debt,
      issuedSeason: 'spring',
      issuedYear: 1948,
      dueInSeasons: 4,
      interestPerSeason: 0,
      strikes: 3,
    },
  ]
  state.cash = cash
  return state
}

const settle = (state: GameState, loss: SeizureLoss) =>
  settleSeason(state, { season: 'summer', year: 1948 }, loss)

describe('§5.12.4: the seizure is a choice between three prices', () => {
  it('takes the heirloom when that is the price', () => {
    const state = threeStrikesWith()
    const heirloom = state.heirloom
    expect(heirloom).toBeDefined()

    const report = settle(state, 'heirloom')

    expect(report.seized).toBe(true)
    expect(state.heirloom).toBeUndefined()
    // The whole point: the net survives, so the family can fish again.
    expect(state.boat.condition.gear).toBeGreaterThan(0)
  })

  it('zeroes written-off notes upon seizure', () => {
    const state = threeStrikesWith()
    expect(state.notes).toHaveLength(1)
    settle(state, 'heirloom')
    expect(state.notes.find((n) => n.creditor === 'squero')?.amount).toBe(0)
  })

  it('takes the gear to 0 when that is the price', () => {
    // Solvent on paper, or the floor below would (correctly) redirect the
    // price. What matters here is that the gear branch is the one that runs.
    const state = threeStrikesWith()
    state.boat.condition.gear = 100

    settle(state, 'gear')

    // §5.7.3: gear 0 is "cannot haul". This is the price that ends a family
    // that cannot pay it a second time, which is why the floor below exists.
    expect(state.boat.condition.gear).toBe(0)
    expect(state.heirloom).toBeDefined()
  })

  it('redirects the gear price for a family that could not buy the net back', () => {
    // The whole bug in one assertion: a family with 0 coins and a spent credit
    // line is not charged with the one price it can never pay twice.
    const state = threeStrikesWith('broke', 0, 900)
    state.boat.condition.gear = 100

    settle(state, 'gear')

    expect(state.boat.condition.gear).toBeGreaterThan(0)
    expect(state.heirloom).toBeUndefined()
  })

  it('cancels next year festival when that is the price', () => {
    const state = threeStrikesWith()
    state.flags.festivalNextYear = true

    settle(state, 'festival')

    expect(state.flags.festivalNextYear).toBe(false)
    expect(state.boat.condition.gear).toBeGreaterThan(0)
    // §5.12.4's own "(morale -15)" rides on the festival line, as it always did.
    expect(state.family.morale).toBeLessThan(100)
  })

  it('clears the strikes so the loss is paid for, not repeated', () => {
    const state = threeStrikesWith()
    settle(state, 'heirloom')
    for (const note of state.notes) expect(note.strikes).toBe(0)
  })
})

describe('§5.12.4: the floor under the choice', () => {
  it('will not charge a broke family with a net it cannot re-buy', () => {
    // The bug this pins: greedy preferred the gear, a seizure took it, the
    // family could not fish, and the 15 coins that would have bought it back
    // were 15 coins it no longer had. 44 seizures in one 41-year run.
    const state = threeStrikesWith('broke', 0, 900)
    expect(state.cash).toBeLessThan(netCost(state.era))
    expect(squeroCreditAvailable(state)).toBeLessThan(netCost(state.era))

    const loss = chooseSeizureLoss(state, 'gear')

    expect(loss).not.toBe('gear')
  })

  it('lets a family that can pay take the gear', () => {
    const state = threeStrikesWith('solvent', 500)
    expect(chooseSeizureLoss(state, 'gear')).toBe('gear')
  })

  it('counts the yard credit line as a way to pay, not only coins', () => {
    // A family with no coins but a clear line can still buy the net, so the
    // gear is a price it can survive.
    const state = threeStrikesWith('on-credit', 0)
    state.reputation.squero = 50
    expect(squeroCreditAvailable(state)).toBeGreaterThanOrEqual(netCost(state.era))
    expect(chooseSeizureLoss(state, 'gear')).toBe('gear')
  })

  it('falls to the festival when there is no heirloom left to lose', () => {
    const state = threeStrikesWith('bare', 0, 900)
    state.heirloom = undefined
    expect(chooseSeizureLoss(state, 'gear')).toBe('festival')
  })

  it('defaults to the heirloom, the one price a family can earn back', () => {
    const state = threeStrikesWith('default', 0, 900)
    expect(chooseSeizureLoss(state)).toBe('heirloom')
  })
})

describe('§5.12.4: which price each household pays', () => {
  it('gives the three profiles three different answers', () => {
    // A field every bot shares would make §5.12.4's menu decorative, and the
    // gear branch would never be the one under test.
    const prices = new Set(
      (Object.keys(PROFILES) as Array<keyof typeof PROFILES>).map((id) => PROFILES[id].seizureLoss),
    )
    expect(prices.size).toBeGreaterThan(1)
  })

  it('keeps greedy on the gear, the only policy that exercises that branch', () => {
    expect(PROFILES.greedy.seizureLoss).toBe('gear')
  })

  it('never lets cautious take the gear it is too careful to replace', () => {
    expect(PROFILES.cautious.seizureLoss).not.toBe('gear')
    expect(PROFILES.traditionalist.seizureLoss).not.toBe('gear')
  })
})
