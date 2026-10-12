/**
 * Traditional Romagnola Briscola tavern minigame rules engine.
 * Resolves card hierarchies, suit advantages, and trick points.
 */

export enum CardSuit {
  Coins = 'coins',
  Cups = 'cups',
  Swords = 'swords',
  Clubs = 'clubs',
}

export enum BriscolaWinner {
  Player = 'player',
  Opponent = 'opponent',
  Draw = 'draw',
}

export interface BriscolaCard {
  suit: CardSuit
  rank: number
  points: number
  power: number
}

const ACE_POINTS = 11
const THREE_POINTS = 10
const KING_POINTS = 4
const KNIGHT_POINTS = 3
const KNAVE_POINTS = 2
const BLANK_POINTS = 0

const ACE_POWER = 10
const THREE_POWER = 9
const KING_POWER = 8
const KNIGHT_POWER = 7
const KNAVE_POWER = 6

/**
 * Creates standard Briscola card with historical card values.
 * Example: createCard(CardSuit.Coins, 1) returns Asso di Denari (11 points).
 */
export function createCard(suit: CardSuit, rank: number): BriscolaCard {
  let points = BLANK_POINTS
  let power = rank

  if (rank === 1) {
    points = ACE_POINTS
    power = ACE_POWER
  } else if (rank === 3) {
    points = THREE_POINTS
    power = THREE_POWER
  } else if (rank === 10) {
    points = KING_POINTS
    power = KING_POWER
  } else if (rank === 9) {
    points = KNIGHT_POINTS
    power = KNIGHT_POWER
  } else if (rank === 8) {
    points = KNAVE_POINTS
    power = KNAVE_POWER
  }

  return {
    suit,
    rank,
    points,
    power,
  }
}

/**
 * Resolves a single trick between lead card and reply card.
 */
export function resolveTrick(
  lead: BriscolaCard,
  reply: BriscolaCard,
  briscolaSuit: CardSuit,
): { winnerIsLead: boolean; points: number } {
  const points = lead.points + reply.points

  if (lead.suit === reply.suit) {
    return {
      winnerIsLead: lead.power >= reply.power,
      points,
    }
  }

  if (reply.suit === briscolaSuit) {
    return {
      winnerIsLead: false,
      points,
    }
  }

  return {
    winnerIsLead: true,
    points,
  }
}

/**
 * Evaluates points from a sequence of completed tricks.
 */
export function calcMatchScore(playerPoints: number, opponentPoints: number): BriscolaWinner {
  if (playerPoints > opponentPoints) {
    return BriscolaWinner.Player
  }

  if (opponentPoints > playerPoints) {
    return BriscolaWinner.Opponent
  }

  return BriscolaWinner.Draw
}
