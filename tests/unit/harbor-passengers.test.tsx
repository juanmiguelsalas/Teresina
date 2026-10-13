/**
 * §5.17's tourist quay: the passenger deck, its slate, and the ride.
 *
 * The three layers are tested where each one lives. The domain tests read
 * `content/rules/passengers.json` through `core/harbor/passengers` — the ten
 * cards, the two decisions, the effect mapping and the era gate — and they are
 * what keeps the screen honest about the content. The store tests drive
 * `takeCharterRide` and look at the save: the fare, the tally, the chronicle
 * entry in lire, and the Tourist Tales the third ride teaches. The screen tests
 * render the quay and take a card's call with a click, because the leaves this
 * namespace exists for are drawn by a component and nowhere else.
 */
import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import passengersData from '../../content/rules/passengers.json' with { type: 'json' }
import { AppTab, useGameStore } from '../../src/app/store.js'
import { TOURISM, lireRate } from '../../src/core/balance.js'
import { createCampaignState } from '../../src/core/campaign/campaign.js'
import {
  PASSENGER_CARDS,
  PASSENGER_IDS,
  type PassengerId,
  TOURIST_TALES_ID,
  charterOpen,
  charterSlate,
  decisionEffects,
  knowledgeAfterRide,
  passengerDecision,
  rideEffects,
  rideSatisfaction,
  talesSatisfactionDelta,
  touristRides,
} from '../../src/core/harbor/passengers.js'
import type { GameState } from '../../src/core/types.js'
import {
  Language,
  formatLogEntry,
  getCatalog,
  type TranslationDictionary,
} from '../../src/i18n/index.js'
import { CharterScreen } from '../../src/ui/screens/CharterScreen.js'

const en = getCatalog(Language.EN)

/**
 * A card's lines in `lang`, or a failure.
 *
 * `passengers` is a `Record<string, …>` — its keys are the content file's — so
 * the compiler cannot promise a hit and a test that indexed it bare would not
 * typecheck. Throwing here is the right failure mode in a test: the line the
 * assertion wanted is the line the catalog does not have.
 */
function lines(lang: Language, id: PassengerId): TranslationDictionary['passengers'][string] {
  const entry = getCatalog(lang).passengers[id]

  if (!entry) {
    throw new Error(`passengers.${id} is missing from ${lang}`)
  }

  return entry
}

/** A land day in Era II with the summer visitors already ashore. */
function quayOpen(overrides: Partial<GameState> = {}): GameState {
  const state = createCampaignState({
    seed: 'charter-test',
    eras: ['e2'],
    bot: 'cautious',
    years: 3,
  })

  return {
    ...state,
    phase: 'land',
    date: { ...state.date, season: 'summer', day: 4 },
    flags: { touristMarketActive: true },
    ...overrides,
  }
}

/** Put the store on the quay with a full land day ahead of it. */
function seed(game: GameState): void {
  useGameStore.setState({
    game,
    landActionsLeft: 3,
    charterTaken: [],
    language: Language.EN,
    activeTab: AppTab.Charter,
    actionsSinceDawn: [],
  })
}

describe('§5.17 passenger deck', () => {
  it('reads the ten cards of the content file, each with two scored decisions', () => {
    expect(PASSENGER_IDS).toHaveLength(10)
    expect(new Set(PASSENGER_IDS).size).toBe(10)
    expect(Object.keys(passengersData.passengers).sort()).toEqual([...PASSENGER_IDS].sort())

    for (const id of PASSENGER_IDS) {
      const card = PASSENGER_CARDS[id]

      expect(card.id).toBe(id)
      expect(card.goodChoice.satisfaction).toBeGreaterThan(0)
      expect(card.badChoice.satisfaction).toBeLessThan(0)
      expect(card.goodChoice.text.length).toBeGreaterThan(0)
      expect(card.badChoice.text.length).toBeGreaterThan(0)
    }
  })

  it('opens the quay only where the era charters a boat and a visitor has been met', () => {
    const closed = quayOpen({ era: 'e2', flags: {} })
    const e1 = quayOpen({ era: 'e1', flags: { touristMarketActive: true } })
    const booked = quayOpen({ era: 'e2', flags: { touristRideBooked: true } })
    const welcomed = quayOpen({ era: 'e3', flags: { touristMarketActive: true } })
    // §6.4's vongolara is not a boat anyone charters: the fare table's own zero.
    const vongolara = quayOpen({ era: 'e4', flags: { touristMarketActive: true } })

    expect(charterOpen(closed)).toBe(false)
    expect(charterOpen(e1)).toBe(false)
    expect(charterOpen(booked)).toBe(true)
    expect(charterOpen(welcomed)).toBe(true)
    expect(charterOpen(vongolara)).toBe(false)
  })

  it('puts the same slate on the quay for the same day, and walks the whole deck over a season', () => {
    const date = { year: 1959, season: 'summer' as const, day: 7 }
    const slate = charterSlate(date)

    expect(slate).toEqual(charterSlate({ ...date }))
    expect(slate).toHaveLength(TOURISM.ridesPerDay)
    expect(new Set(slate).size).toBe(TOURISM.ridesPerDay)
    expect(slate.every((id) => PASSENGER_IDS.includes(id))).toBe(true)

    // The stride is coprime with the deck (validate-rules asserts it too), which
    // is what makes a summer of walks meet all ten cards: 4 days x 2 rides.
    const met = new Set<string>()
    for (let day = 1; day <= 25; day += 1) {
      for (const id of charterSlate({ year: 1959, season: 'summer', day })) {
        met.add(id)
      }
    }

    expect(met.size).toBe(PASSENGER_IDS.length)
  })

  it('maps a card’s call onto §13.4’s own effects, and dispatches nothing for a zero', () => {
    const councillor = PASSENGER_CARDS.local_notable
    const photographer = PASSENGER_CARDS.photographer

    expect(decisionEffects(councillor, 'good')).toEqual([
      { kind: 'rep', faction: 'village', delta: 3 },
    ])
    expect(decisionEffects(councillor, 'bad')).toEqual([
      { kind: 'rep', faction: 'village', delta: -2 },
    ])
    // recognition: 0 on the bad call is the card saying "nothing here", not an
    // effect: `+0` in the save would be a line the screen then has to explain.
    expect(decisionEffects(photographer, 'bad')).toEqual([])
    expect(decisionEffects(photographer, 'good')).toEqual([{ kind: 'recognition', delta: 2 }])

    const family = decisionEffects(PASSENGER_CARDS.german_family, 'good')
    expect(family).toEqual([{ kind: 'cash', delta: 3 }])
  })

  it('scores a ride, and scores it a point higher once Tourist Tales are known', () => {
    const child = PASSENGER_CARDS.seasick_child

    expect(talesSatisfactionDelta()).toBe(1)
    expect(rideSatisfaction(child, 'good', [])).toBe(passengerDecision(child, 'good').satisfaction)
    expect(rideSatisfaction(child, 'good', [TOURIST_TALES_ID])).toBe(
      passengerDecision(child, 'good').satisfaction + 1,
    )
    // The card's own −1 is not improved by knowing better stories.
    expect(rideSatisfaction(child, 'bad', [TOURIST_TALES_ID])).toBe(0)
  })

  it('pays the era’s fare, writes the chronicle line in lire, and teaches Tales on the third ride', () => {
    const effects = rideEffects({
      card: PASSENGER_CARDS.german_family,
      verdict: 'good',
      era: 'e2',
      rides: 0,
      knowledge: [],
    })

    const fare = TOURISM.fareCoins.e2
    expect(effects).toContainEqual({ kind: 'cash', delta: fare })
    expect(effects).toContainEqual({
      kind: 'log',
      key: 'log.nina.tourist.ride',
      // The fare plus the family's tip, in the lire §5.12 keeps cosmetic.
      vars: { income: (fare + 3) * lireRate('e2') },
    })
    expect(effects.some((effect) => effect.kind === 'knowledge')).toBe(false)

    const third = rideEffects({
      card: PASSENGER_CARDS.german_family,
      verdict: 'good',
      era: 'e2',
      rides: TOURISM.ridesToLearnTales - 1,
      knowledge: [],
    })
    expect(third).toContainEqual({ kind: 'knowledge', add: TOURIST_TALES_ID })

    // Already known: the rides do not teach it twice.
    const known = rideEffects({
      card: PASSENGER_CARDS.german_family,
      verdict: 'good',
      era: 'e2',
      rides: 5,
      knowledge: [TOURIST_TALES_ID],
    })
    expect(known.some((effect) => effect.kind === 'knowledge')).toBe(false)
  })
})

describe('§5.17 charter rides in the store', () => {
  beforeEach(() => {
    seed(quayOpen())
  })

  it('refuses a quay with no visitors, and a card that is not waiting there', () => {
    seed(quayOpen({ era: 'e1', flags: { touristMarketActive: true } }))
    expect(useGameStore.getState().takeCharterRide('photographer', 'good').messageKey).toBe(
      'charter.outcomes.noVisitors',
    )

    seed(quayOpen())
    const slate = charterSlate(useGameStore.getState().game.date)
    const stranger = PASSENGER_IDS.find((id) => !slate.includes(id))!

    expect(useGameStore.getState().takeCharterRide(stranger, 'good').messageKey).toBe(
      'charter.outcomes.notOnQuay',
    )
  })

  it('carries a card: fare, effects, tally, chronicle entry and one action of the day', () => {
    const before = useGameStore.getState()
    const slate = charterSlate(before.game.date)
    const id = slate.find((card) => card === 'local_notable') ?? slate[0]!
    const card = PASSENGER_CARDS[id]
    const cashBefore = before.game.cash
    const villageBefore = before.game.reputation.village

    const outcome = useGameStore.getState().takeCharterRide(id, 'good')
    const after = useGameStore.getState()

    expect(outcome.success).toBe(true)
    expect(outcome.messageKey).toBe('charter.outcomes.carried')

    const fare = TOURISM.fareCoins.e2
    const tip = passengerDecision(card, 'good').cash ?? 0
    expect(after.game.cash).toBe(cashBefore + fare + tip)
    expect(after.game.reputation.village).toBe(
      villageBefore + (passengerDecision(card, 'good').rep?.village ?? 0),
    )
    expect(after.landActionsLeft).toBe(before.landActionsLeft - 1)
    expect(after.charterTaken).toEqual([{ id, verdict: 'good' }])
    expect(touristRides(after.game.flags)).toBe(1)

    const entry = after.game.log.at(-1)!
    expect(entry.templateKey).toBe('log.nina.tourist.ride')
    expect(entry.owner).toBe('nina')
    expect(entry.vars.income).toBe((fare + tip) * lireRate('e2'))

    // And the line the player reads is the fare in the era's lire, in the
    // active language: no template placeholder survives to the calendar.
    for (const lang of [Language.EN, Language.IT, Language.ES]) {
      const line = formatLogEntry(lang, entry)

      expect(line).toContain(String((fare + tip) * lireRate('e2')))
      expect(line).not.toContain('%{')
    }
  })

  it('will not carry the same card twice in a day, and will not sail a day with no action left', () => {
    const id = charterSlate(useGameStore.getState().game.date)[0]!

    expect(useGameStore.getState().takeCharterRide(id, 'good').success).toBe(true)
    expect(useGameStore.getState().takeCharterRide(id, 'bad').messageKey).toBe(
      'charter.outcomes.alreadyCarried',
    )

    const second = charterSlate(useGameStore.getState().game.date)[1]!
    expect(useGameStore.getState().takeCharterRide(second, 'good').success).toBe(true)

    useGameStore.setState({ landActionsLeft: 0 })
    const third = quayOpen({
      flags: { touristMarketActive: true },
      date: { year: 1959, season: 'summer', day: 9 },
    })
    const untouched = charterSlate(third.date)[0]!
    seed(third)
    useGameStore.setState({ landActionsLeft: 0 })

    expect(useGameStore.getState().takeCharterRide(untouched, 'good').messageKey).toBe(
      'charter.outcomes.noDayLeft',
    )
    expect(touristRides(useGameStore.getState().game.flags)).toBe(0)
  })

  it('teaches Tourist Tales on the third ride, and that ride is told with them', () => {
    // The card is earned by the ride count, so the ride that reaches it is the
    // ride where the stories were told — it scores the point it just earned.
    expect(knowledgeAfterRide([], TOURISM.ridesToLearnTales - 1)).toContain(TOURIST_TALES_ID)
    expect(knowledgeAfterRide([], TOURISM.ridesToLearnTales - 2)).not.toContain(TOURIST_TALES_ID)

    seed(
      quayOpen({
        flags: { touristMarketActive: true, touristRides: TOURISM.ridesToLearnTales - 1 },
      }),
    )

    const id = charterSlate(useGameStore.getState().game.date)[0]!
    const outcome = useGameStore.getState().takeCharterRide(id, 'good')
    const after = useGameStore.getState()

    expect(outcome.success).toBe(true)
    expect(after.game.knowledge.owner).toContain(TOURIST_TALES_ID)
    expect(touristRides(after.game.flags)).toBe(TOURISM.ridesToLearnTales)
    expect(after.game.flags.passengerSatisfaction).toBe(
      rideSatisfaction(PASSENGER_CARDS[id], 'good', [TOURIST_TALES_ID]),
    )
  })
})

describe('§5.17 the charter quay screen', () => {
  beforeEach(() => {
    seed(quayOpen())
  })

  it('draws the ten cards, both calls each, and what is waiting on the quay', () => {
    render(<CharterScreen />)

    for (const id of PASSENGER_IDS) {
      // Twice for today's two: once on the quay as a decision, once in the deck
      // as the reference line.
      const card = lines(Language.EN, id)

      expect(screen.getAllByText(card.title).length).toBeGreaterThan(0)
      expect(screen.getAllByText(card.prompt).length).toBeGreaterThan(0)
      expect(screen.getAllByText(card.goodChoice).length).toBeGreaterThan(0)
      expect(screen.getAllByText(card.badChoice).length).toBeGreaterThan(0)
    }

    expect(screen.getByText(en.charter.quayTitle)).toBeDefined()
    expect(screen.getByText(en.charter.deckTitle)).toBeDefined()
  })

  it('offers today’s two cards as decisions and carries the one the player calls', () => {
    const slate = charterSlate(useGameStore.getState().game.date)
    render(<CharterScreen />)

    for (const id of slate) {
      const card = lines(Language.EN, id)

      expect(screen.getByRole('button', { name: card.goodChoice })).toBeDefined()
      expect(screen.getByRole('button', { name: card.badChoice })).toBeDefined()
    }

    fireEvent.click(screen.getByRole('button', { name: lines(Language.EN, slate[0]!).goodChoice }))

    const after = useGameStore.getState()
    expect(after.landActionsLeft).toBe(2)
    expect(after.charterTaken).toEqual([{ id: slate[0], verdict: 'good' }])
    // The card's own line is the receipt: its title is named in the day's log
    // and the two calls are replaced by what the call was worth.
    expect(screen.getByText(`• ${lines(Language.EN, slate[0]!).title}`)).toBeDefined()
    expect(screen.getByText(en.charter.satisfactionLabel)).toBeDefined()
  })

  it('reads the quay in the active language', () => {
    useGameStore.setState({ language: Language.IT })
    const slate = charterSlate(useGameStore.getState().game.date)
    const it = getCatalog(Language.IT)
    render(<CharterScreen />)

    expect(screen.getByText(it.charter.title)).toBeDefined()
    expect(screen.getAllByText(lines(Language.IT, slate[0]!).title).length).toBeGreaterThan(0)
    expect(
      screen.getByRole('button', { name: lines(Language.IT, slate[0]!).goodChoice }),
    ).toBeDefined()
  })

  it('says so when nobody charters a boat yet', () => {
    seed(quayOpen({ era: 'e1', flags: {} }))
    render(<CharterScreen />)

    expect(screen.getByText(en.charter.closedTitle)).toBeDefined()
    expect(screen.getByText(en.charter.closedDesc)).toBeDefined()
    expect(screen.queryByText(en.charter.quayTitle)).toBeNull()
    // The deck is a reference and stays readable: it is the guide's own table.
    expect(screen.getAllByText(lines(Language.EN, 'photographer').title).length).toBeGreaterThan(0)
  })
})
