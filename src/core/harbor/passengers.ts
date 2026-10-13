/**
 * §5.17's tourist rides: the ten passenger cards of §9.5
 * (`content/rules/passengers.json`), drawn on a land day once the summer
 * visitors have found the quay.
 *
 * The module is the deck's whole rule set and it invents no number: the ten
 * cards, their prompts and their two decisions each are the content file's, the
 * fare and the slate shape are `balance.tourism`, and §9.3's Tourism Tales —
 * "3 tourist rides" as its `source` — is granted here, at the count its own card
 * writes.
 *
 * What the guide does write down, and what this reads: every card carries a
 * `satisfaction` score and a handful of explicit effects (`cash`, `morale`,
 * `recognition`, `rep`). The effects are the consequences and they are mapped
 * onto §13.4's own effect union — nothing new is dispatched — while
 * `satisfaction` is the ride's score, because §5.17 never spends it. See
 * `tourism.$satisfactionNote` in `balance.json` for that reading.
 *
 * Two flags open the desk, and they are the ones the §9.4 chapter tables
 * already set for it: `touristMarketActive` (§6.2's `e2_first_tourists`, the
 * season the northern pensions discover the village) and `touristRideBooked`
 * (`e2_tourist_ride_request`, a booking taken at the osteria). Before either,
 * nobody steps onto the quay for a ride, so nothing here is reachable — which is
 * what an era whose `fareCoins` is 0 says as well.
 */
import knowledgeData from '../../../content/rules/knowledge.json' with { type: 'json' }
import passengersData from '../../../content/rules/passengers.json' with { type: 'json' }
import { TOURISM, lireRate } from '../balance.js'
import type { EventEffect } from '../events/engine.js'
import { dayIndex } from '../rng.js'
import type { EraId, Faction, GameDate, GameFlags, GameState } from '../types.js'

/** The card ids, taken from the catalog: a card added to the file is a card here. */
export type PassengerId = keyof typeof passengersData.passengers

/** Which of a card's two decisions was taken. */
export type PassengerVerdict = 'good' | 'bad'

/** Both verdicts, in the order the screen draws them. */
export const PASSENGER_VERDICTS: readonly PassengerVerdict[] = ['good', 'bad']

/** One of a card's two decisions: its words, its score and its effects. */
export interface PassengerDecision {
  /** The line as written for the table. The screen draws the catalog's translation. */
  readonly text: string
  /** +1 or +2 for the good call, -1 for the bad one. Never spent — see the header. */
  readonly satisfaction: number
  readonly cash?: number
  readonly morale?: number
  readonly recognition?: number
  /** Reputation per faction, in the units §5.14's standings use. */
  readonly rep?: Readonly<Partial<Record<Faction, number>>>
}

/** A passenger card exactly as `content/rules/passengers.json` writes it. */
export interface PassengerCard {
  readonly id: string
  /** The key its art is filed under in `content/art/manifest.json`. */
  readonly manifestKey: string
  readonly title: string
  readonly titleIt: string
  readonly prompt: string
  readonly goodChoice: PassengerDecision
  readonly badChoice: PassengerDecision
}

export const PASSENGER_CARDS = passengersData.passengers as unknown as Readonly<
  Record<PassengerId, PassengerCard>
>

/**
 * The deck in file order, which is the order the slate walks it in.
 *
 * `Object.keys` keeps JSON's own order, so the walk is a property of the file
 * rather than of a second list to keep in step with it: reordering the cards in
 * `passengers.json` changes which ones a given day offers, and nothing else.
 */
export const PASSENGER_IDS = Object.keys(PASSENGER_CARDS) as readonly PassengerId[]

/**
 * §9.3's Tourist Tales, the card the rides tell.
 *
 * Its `source` is "3 tourist rides" and its modifier is +1 satisfaction a ride;
 * both are read rather than restated, so the card and the loop cannot disagree.
 */
export const TOURIST_TALES_ID = 'tourist_tales'

/** The chronicle template a ride writes (`logbook.templates`, both languages). */
export const TOURIST_RIDE_LOG = 'log.nina.tourist.ride'

/** The flags §9.4's Era II table sets that put visitors on the quay. */
export const TOURIST_MARKET_FLAG = 'touristMarketActive'
export const TOURIST_RIDE_BOOKED_FLAG = 'touristRideBooked'

/** The durable counters the rides keep, all of them in `GameState.flags`. */
export const TOURIST_RIDES_FLAG = 'touristRides'
export const PASSENGER_SATISFACTION_FLAG = 'passengerSatisfaction'
export const PASSENGER_CARRIED_FLAG = 'passengerCarried'

/** The card, typed. */
export function passengerCard(id: PassengerId): PassengerCard {
  return PASSENGER_CARDS[id]
}

/** The decision the verdict names. */
export function passengerDecision(
  card: PassengerCard,
  verdict: PassengerVerdict,
): PassengerDecision {
  return verdict === 'good' ? card.goodChoice : card.badChoice
}

/** What a ride pays in `era`, or 0 in an era that charters no boat. */
export function rideFareCoins(era: EraId): number {
  return TOURISM.fareCoins[era] ?? 0
}

/**
 * Whether the quay has visitors to offer.
 *
 * Two conditions, and each one is a fact about the campaign rather than a
 * number: the era has to be one that charters a boat at all (`fareCoins`), and
 * one of §9.4's two contacts has to have happened. A summer whose first
 * tourists were called at sea, or whose ride was never booked, is a summer the
 * family fished through — which is the shape §9.4's flags were written in.
 */
export function charterOpen(game: Pick<GameState, 'era' | 'flags'>): boolean {
  if (rideFareCoins(game.era) <= 0) {
    return false
  }

  return game.flags[TOURIST_MARKET_FLAG] === true || game.flags[TOURIST_RIDE_BOOKED_FLAG] === true
}

/**
 * The cards waiting on the quay today.
 *
 * Deterministic in the calendar, like §5.12's market bulletin: the walk starts
 * at the day's own index and steps through the deck by `slateStride`, so a
 * reload re-derives the same visitors instead of drawing new ones, and no RNG
 * stream has to be threaded through — or persisted — for it. The stride is
 * coprime with the deck size (asserted by `validate-rules`), which is what makes
 * a season of two-a-day walks reach all ten cards rather than cycling a subset.
 */
export function charterSlate(date: GameDate): readonly PassengerId[] {
  const deck = PASSENGER_IDS
  const stride = TOURISM.slateStride
  const first = (dayIndex(date.year, date.season, date.day) * stride) % deck.length
  const count = Math.min(TOURISM.ridesPerDay, deck.length)

  return Array.from({ length: count }, (_, ride) => deck[(first + ride * stride) % deck.length]!)
}

/**
 * The card's consequences, as the effects the event engine already applies.
 *
 * One effect per non-zero line: the content writes `recognition: 0` on a bad
 * call, which is the card saying "this one costs you nothing there" and not an
 * effect to dispatch. `satisfaction` is deliberately not among them — see this
 * module's header.
 */
export function decisionEffects(card: PassengerCard, verdict: PassengerVerdict): EventEffect[] {
  const decision = passengerDecision(card, verdict)
  const effects: EventEffect[] = []

  if (decision.cash) {
    effects.push({ kind: 'cash', delta: decision.cash })
  }

  if (decision.morale) {
    effects.push({ kind: 'morale', delta: decision.morale })
  }

  if (decision.recognition) {
    effects.push({ kind: 'recognition', delta: decision.recognition })
  }

  for (const [faction, delta] of Object.entries(decision.rep ?? {})) {
    if (delta) {
      effects.push({ kind: 'rep', faction: faction as Faction, delta })
    }
  }

  return effects
}

/**
 * What the ride is worth, before the fare: the card's own score plus §9.3's
 * Tourist Tales once the family tells the visitors' stories well.
 *
 * The modifier is the knowledge card's `modifiers.passengerSatisfactionDelta`,
 * read from `content/rules/knowledge.json` — "+1 passenger satisfaction
 * (1/ride)" is its own line, and a copy of the number here would be a second
 * place for it to be wrong.
 */
export function rideSatisfaction(
  card: PassengerCard,
  verdict: PassengerVerdict,
  knowledge: readonly string[],
): number {
  const base = passengerDecision(card, verdict).satisfaction

  return base + (knowledge.includes(TOURIST_TALES_ID) ? talesSatisfactionDelta() : 0)
}

/** The known cards' modifier for a satisfied passenger, or 0 if none declares one. */
export function talesSatisfactionDelta(): number {
  const cards = knowledgeData.cards as Record<
    string,
    { modifiers?: { passengerSatisfactionDelta?: number } }
  >

  return cards[TOURIST_TALES_ID]?.modifiers?.passengerSatisfactionDelta ?? 0
}

/**
 * The cards the family holds once this ride is told.
 *
 * §9.3's Tourist Tales is earned *by* the third ride rather than after it: the
 * ride that reaches the count is the one where the stories were told well, so
 * that ride is told with them and scores a point more. The counter is the
 * caller's to write, like every other tally in `flags`; what the count means is
 * this module's.
 */
export function knowledgeAfterRide(knowledge: readonly string[], rides: number): readonly string[] {
  if (rides + 1 >= TOURISM.ridesToLearnTales && !knowledge.includes(TOURIST_TALES_ID)) {
    return [...knowledge, TOURIST_TALES_ID]
  }

  return knowledge
}

/**
 * Everything one ride does to the family, in the order it happens: the card's
 * own effects, the fare, the chronicle line, and — on the third ride — the
 * knowledge the rides were always going to teach.
 *
 * `rides` is the count *before* this one, so the caller passes what the save
 * holds and this module decides what the ride makes of it.
 */
export function rideEffects(input: {
  card: PassengerCard
  verdict: PassengerVerdict
  era: EraId
  rides: number
  knowledge: readonly string[]
}): EventEffect[] {
  const { card, verdict, era, rides, knowledge } = input
  const fare = rideFareCoins(era)
  const tip = passengerDecision(card, verdict).cash ?? 0
  const effects = decisionEffects(card, verdict)

  effects.push({ kind: 'cash', delta: fare })
  effects.push({
    kind: 'log',
    key: TOURIST_RIDE_LOG,
    // The template reads "Earned {income} lire", and §5.12's lire is the
    // cosmetic figure: a coin is worth `lireRate(era)` of them.
    vars: { income: (fare + tip) * lireRate(era) },
  })

  const after = knowledgeAfterRide(knowledge, rides)

  if (!knowledge.includes(TOURIST_TALES_ID) && after.includes(TOURIST_TALES_ID)) {
    effects.push({ kind: 'knowledge', add: TOURIST_TALES_ID })
  }

  return effects
}

/** Rides the family has carried, from the save's own tally. */
export function touristRides(flags: GameFlags): number {
  const rides = flags[TOURIST_RIDES_FLAG]

  return typeof rides === 'number' ? rides : 0
}

/** The rides' running score, from the save's own tally. */
export function passengerSatisfaction(flags: GameFlags): number {
  const total = flags[PASSENGER_SATISFACTION_FLAG]

  return typeof total === 'number' ? total : 0
}

/** How many times each card has been carried, keyed by card id. */
export function passengerCarried(flags: GameFlags): Readonly<Record<string, number>> {
  const carried = flags[PASSENGER_CARRIED_FLAG]

  return carried !== null && typeof carried === 'object' && !Array.isArray(carried)
    ? (carried as Record<string, number>)
    : {}
}
