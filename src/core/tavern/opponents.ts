/**
 * Tavern Briscola opponent profiles and artificial intelligence heuristics.
 * Implements distinctive playstyles for Romagnolo tavern card players.
 */

import {
  type BriscolaCard,
  type CardSuit,
  resolveTrick,
} from './briscola.js'

export enum OpponentStyle {
  Aggressive = 'aggressive',
  Cautious = 'cautious',
  Bluffer = 'bluffer',
  Classical = 'classical',
}

export enum OpponentId {
  GigiIlMoro = 'gigi',
  ZioTonino = 'tonino',
  Adelmo = 'adelmo',
  DonAldo = 'don_aldo',
}

export interface OpponentProfile {
  readonly id: OpponentId
  readonly name: string
  readonly nickname: string
  readonly style: OpponentStyle
  readonly barkWin: string
  readonly barkLose: string
}

export const TAVERN_OPPONENTS: Record<OpponentId, OpponentProfile> = {
  [OpponentId.GigiIlMoro]: {
    id: OpponentId.GigiIlMoro,
    name: 'Gigi',
    nickname: 'Il Moro',
    style: OpponentStyle.Aggressive,
    barkWin: '¡Aquí manda el Moro!',
    barkLose: 'Maldito viento de levante...',
  },
  [OpponentId.ZioTonino]: {
    id: OpponentId.ZioTonino,
    name: 'Tonino',
    nickname: 'El Prudente',
    style: OpponentStyle.Cautious,
    barkWin: 'Poco a poco se llena la nasa.',
    barkLose: 'Has jugado con cabeza, muchacho.',
  },
  [OpponentId.Adelmo]: {
    id: OpponentId.Adelmo,
    name: 'Adelmo',
    nickname: 'El Contrabandista',
    style: OpponentStyle.Bluffer,
    barkWin: 'Nunca confíes en una mala mano.',
    barkLose: 'Esta ronda me la apunto...',
  },
  [OpponentId.DonAldo]: {
    id: OpponentId.DonAldo,
    name: 'Don Aldo',
    nickname: 'El Párroco',
    style: OpponentStyle.Classical,
    barkWin: 'La paciencia es virtud cristiana.',
    barkLose: 'Buen juego y mejor compañía.',
  },
}

function getFirstCard(cards: readonly BriscolaCard[]): BriscolaCard {
  const card = cards[0]
  if (!card) {
    throw new Error('Cards collection cannot be empty')
  }

  return card
}

/**
 * Selects card based on tactical style and current table context.
 */
export function chooseCard(
  hand: readonly BriscolaCard[],
  leadCard: BriscolaCard | null,
  briscolaSuit: CardSuit,
  style: OpponentStyle,
): BriscolaCard {
  if (hand.length === 0) {
    throw new Error('Hand cannot be empty')
  }

  if (hand.length === 1) {
    return getFirstCard(hand)
  }

  // When leading the trick
  if (leadCard === null) {
    return pickLeadCard(hand, briscolaSuit, style)
  }

  // When replying to a lead card
  return pickReplyCard(hand, leadCard, briscolaSuit, style)
}

/**
 * Heuristics for opening trick.
 */
function pickLeadCard(
  hand: readonly BriscolaCard[],
  briscolaSuit: CardSuit,
  style: OpponentStyle,
): BriscolaCard {
  const nonTrumpCards = hand.filter((c) => c.suit !== briscolaSuit)
  const pool = nonTrumpCards.length > 0 ? nonTrumpCards : hand

  if (style === OpponentStyle.Aggressive) {
    // Lead with highest power to take control early
    const sorted = [...pool].sort((a, b) => b.power - a.power)
    return getFirstCard(sorted)
  }

  // Cautious, Bluffer, Classical: dump low points / blanks first
  const sorted = [...pool].sort((a, b) => a.points - b.points || a.power - b.power)
  return getFirstCard(sorted)
}

/**
 * Heuristics for replying to lead card.
 */
function pickReplyCard(
  hand: readonly BriscolaCard[],
  lead: BriscolaCard,
  briscolaSuit: CardSuit,
  style: OpponentStyle,
): BriscolaCard {
  const winningReplies: BriscolaCard[] = []
  const losingReplies: BriscolaCard[] = []

  for (const card of hand) {
    const trick = resolveTrick(lead, card, briscolaSuit)
    if (!trick.winnerIsLead) {
      winningReplies.push(card)
    } else {
      losingReplies.push(card)
    }
  }

  // Aggressive: try to win high-point tricks with whatever it takes
  if (style === OpponentStyle.Aggressive && winningReplies.length > 0) {
    const sorted = winningReplies.sort((a, b) => a.power - b.power)
    return getFirstCard(sorted)
  }

  // If trick has significant points (> 3), try to take it cheaply
  if (lead.points >= 3 && winningReplies.length > 0) {
    // Prefer winning with non-trump if possible
    const nonTrumpWins = winningReplies.filter((c) => c.suit !== briscolaSuit)
    if (nonTrumpWins.length > 0) {
      const sorted = nonTrumpWins.sort((a, b) => a.power - b.power)
      return getFirstCard(sorted)
    }

    if (style !== OpponentStyle.Cautious || lead.points >= 10) {
      const sorted = winningReplies.sort((a, b) => a.power - b.power)
      return getFirstCard(sorted)
    }
  }

  // Otherwise, sacrifice lowest value card
  if (losingReplies.length > 0) {
    const sorted = losingReplies.sort((a, b) => a.points - b.points || a.power - b.power)
    return getFirstCard(sorted)
  }

  const fallback = winningReplies.sort((a, b) => a.points - b.points)
  return getFirstCard(fallback)
}
