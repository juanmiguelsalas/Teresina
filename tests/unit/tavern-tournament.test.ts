import { describe, expect, it } from 'vitest'
import { CardSuit, createCard } from '../../src/core/tavern/briscola.js'
import {
  chooseCard,
  OpponentId,
  OpponentStyle,
  TAVERN_OPPONENTS,
} from '../../src/core/tavern/opponents.js'
import {
  finishMatch,
  getRoundOpponent,
  getTournamentReward,
  MatchResult,
  startTournament,
  TournamentStage,
} from '../../src/core/tavern/tournament.js'

describe('tavern tournament and AI mechanics', () => {
  it('exposes distinct opponent profiles with barks', () => {
    expect(TAVERN_OPPONENTS[OpponentId.GigiIlMoro].style).toBe(OpponentStyle.Aggressive)
    expect(TAVERN_OPPONENTS[OpponentId.ZioTonino].style).toBe(OpponentStyle.Cautious)
    expect(TAVERN_OPPONENTS[OpponentId.Adelmo].style).toBe(OpponentStyle.Bluffer)
    expect(TAVERN_OPPONENTS[OpponentId.DonAldo].style).toBe(OpponentStyle.Classical)
  })

  it('selects lead card according to style', () => {
    const aceCoins = createCard(CardSuit.Coins, 1)
    const twoCoins = createCard(CardSuit.Coins, 2)
    const sevenCups = createCard(CardSuit.Cups, 7)
    const hand = [aceCoins, twoCoins, sevenCups]

    // Aggressive leads with highest power
    const aggCard = chooseCard(hand, null, CardSuit.Swords, OpponentStyle.Aggressive)
    expect(aggCard.rank).toBe(1)

    // Cautious dumps blank card with low power
    const cAutCard = chooseCard(hand, null, CardSuit.Swords, OpponentStyle.Cautious)
    expect(cAutCard.rank).toBe(2)
  })

  it('progresses through tournament bracket until championship', () => {
    let t = startTournament(15)
    expect(t.currentStage).toBe(TournamentStage.QuarterFinals)
    expect(getRoundOpponent(t.currentStage)).toBe(OpponentId.ZioTonino)

    t = finishMatch(t, MatchResult.Victory, 65, 55)
    expect(t.currentStage).toBe(TournamentStage.SemiFinals)
    expect(getRoundOpponent(t.currentStage)).toBe(OpponentId.Adelmo)

    t = finishMatch(t, MatchResult.Victory, 70, 50)
    expect(t.currentStage).toBe(TournamentStage.GrandFinal)
    expect(getRoundOpponent(t.currentStage)).toBe(OpponentId.GigiIlMoro)

    t = finishMatch(t, MatchResult.Victory, 62, 58)
    expect(t.currentStage).toBe(TournamentStage.Champion)

    const reward = getTournamentReward(t.currentStage)
    expect(reward.coins).toBe(75)
    expect(reward.villageRep).toBe(8)
    expect(reward.fleetRep).toBe(4)
  })

  it('handles tournament elimination on defeat', () => {
    let t = startTournament(15)
    t = finishMatch(t, MatchResult.Defeat, 40, 80)
    expect(t.currentStage).toBe(TournamentStage.Eliminated)

    const reward = getTournamentReward(t.currentStage)
    expect(reward.coins).toBe(0)
    expect(reward.villageRep).toBe(0)
  })
})
