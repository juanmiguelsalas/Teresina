/**
 * Briscola knockout tournament progression and prize distribution.
 * Supports on-demand participation during tavern visits.
 */

import { OpponentId } from './opponents.js'

export enum TournamentStage {
  QuarterFinals = 'quarter_finals',
  SemiFinals = 'semi_finals',
  GrandFinal = 'grand_final',
  Champion = 'champion',
  Eliminated = 'eliminated',
}

export enum MatchResult {
  Victory = 'victory',
  Defeat = 'defeat',
}

export interface TournamentReward {
  readonly coins: number
  readonly villageRep: number
  readonly fleetRep: number
}

export interface TournamentMatch {
  readonly stage: TournamentStage
  readonly opponentId: OpponentId
  readonly playerScore: number
  readonly opponentScore: number
}

export interface TournamentState {
  readonly currentStage: TournamentStage
  readonly matchesPlayed: readonly TournamentMatch[]
  readonly totalPrizeCoins: number
}

const DEFAULT_ENTRY_FEE = 15
const QUARTER_FINAL_OPPONENT = OpponentId.ZioTonino
const SEMI_FINAL_OPPONENT = OpponentId.Adelmo
const GRAND_FINAL_OPPONENT = OpponentId.GigiIlMoro

const SEMI_PRIZE_COINS = 25
const CHAMPION_PRIZE_COINS = 75
const CHAMPION_VILLAGE_REP = 8
const CHAMPION_FLEET_REP = 4

/**
 * Initializes a new Briscola tournament run.
 */
export function startTournament(entryFee = DEFAULT_ENTRY_FEE): TournamentState {
  return {
    currentStage: TournamentStage.QuarterFinals,
    matchesPlayed: [],
    totalPrizeCoins: entryFee * 2,
  }
}

/**
 * Identifies the designated opponent for each bracket round.
 */
export function getRoundOpponent(stage: TournamentStage): OpponentId {
  if (stage === TournamentStage.QuarterFinals) {
    return QUARTER_FINAL_OPPONENT
  }

  if (stage === TournamentStage.SemiFinals) {
    return SEMI_FINAL_OPPONENT
  }

  return GRAND_FINAL_OPPONENT
}

/**
 * Records match outcome and advances or eliminates player from the bracket.
 */
export function finishMatch(
  state: TournamentState,
  result: MatchResult,
  playerScore: number,
  opponentScore: number,
): TournamentState {
  if (
    state.currentStage === TournamentStage.Champion ||
    state.currentStage === TournamentStage.Eliminated
  ) {
    return state
  }

  const match: TournamentMatch = {
    stage: state.currentStage,
    opponentId: getRoundOpponent(state.currentStage),
    playerScore,
    opponentScore,
  }

  const updatedMatches = [...state.matchesPlayed, match]

  if (result === MatchResult.Defeat) {
    return {
      currentStage: TournamentStage.Eliminated,
      matchesPlayed: updatedMatches,
      totalPrizeCoins: 0,
    }
  }

  let nextStage = TournamentStage.SemiFinals
  if (state.currentStage === TournamentStage.SemiFinals) {
    nextStage = TournamentStage.GrandFinal
  } else if (state.currentStage === TournamentStage.GrandFinal) {
    nextStage = TournamentStage.Champion
  }

  return {
    currentStage: nextStage,
    matchesPlayed: updatedMatches,
    totalPrizeCoins: state.totalPrizeCoins + SEMI_PRIZE_COINS,
  }
}

/**
 * Returns rewards earned according to final tournament outcome.
 */
export function getTournamentReward(stage: TournamentStage): TournamentReward {
  if (stage === TournamentStage.Champion) {
    return {
      coins: CHAMPION_PRIZE_COINS,
      villageRep: CHAMPION_VILLAGE_REP,
      fleetRep: CHAMPION_FLEET_REP,
    }
  }

  if (stage === TournamentStage.GrandFinal) {
    return {
      coins: SEMI_PRIZE_COINS,
      villageRep: 2,
      fleetRep: 0,
    }
  }

  return {
    coins: 0,
    villageRep: 0,
    fleetRep: 0,
  }
}
