/**
 * The results the store hands back from yard work and from the ledger, and the
 * lines they become.
 *
 * The store answers with a catalog key and its parameters rather than a
 * sentence, which is what keeps a result in the player's language — and also
 * what makes the failure mode silent. A mistyped key, a key one catalog never
 * received, or a branch that goes back to writing Italian prose all still read
 * as a working message on screen.
 *
 * So this guard drives every branch the player can reach — the eight ways yard
 * work can land, the four the engine install can, the three the ledger can —
 * and resolves the key the store names against each catalog *directly*, not
 * through `translate`'s English fallback, which would hand back the English
 * line and call it a translation. It then clicks its way through the two
 * screens that show these lines, because a store result that never reaches the
 * interface is not the result the player reads.
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import {
  DayChoice,
  SqueroPaymentMethod,
  SqueroWorkMode,
  useGameStore,
  type NoteOutcome,
} from '../../src/app/store.js'
import { formatOutcome, getCatalog, Language, type ActionOutcome } from '../../src/i18n/index.js'
import type { EraId } from '../../src/core/types.js'
import { LogbookScreen, LogbookTab } from '../../src/ui/screens/LogbookScreen.js'
import { SqueroScreen, SqueroTab } from '../../src/ui/screens/SqueroScreen.js'
import { catalogLeaves, requiredCatalogString } from '../helpers/catalog.js'

const LANGUAGES = [Language.EN, Language.IT, Language.ES] as const

const store = (): ReturnType<typeof useGameStore.getState> => useGameStore.getState()

interface YardSetup {
  era?: EraId
  cash?: number
  hull?: number
  gear?: number
  squeroRep?: number
  hasEngine?: boolean
}

/**
 * Opens the yard: Era II, money in the chest, a sound hull and worn gear
 * unless the case says otherwise. Gear starts under the replace threshold so
 * the replacement branches are reachable, and the repair ones move the hull,
 * which sits above it.
 */
function openYard(setup: YardSetup = {}): void {
  store().initGame('outcome-case', setup.era ?? 'e2')
  const game = store().game

  useGameStore.setState({
    game: {
      ...game,
      cash: setup.cash ?? 5000,
      boat: {
        ...game.boat,
        hasEngine: setup.hasEngine ?? false,
        condition: {
          ...game.boat.condition,
          hull: setup.hull ?? 80,
          gear: setup.gear ?? 80,
        },
      },
      reputation: { ...game.reputation, squero: setup.squeroRep ?? 50 },
    },
  })
}

interface OutcomeCase {
  /** What the branch is, for the failure message. */
  name: string
  /** Arranges the state and takes the action. */
  take: () => ActionOutcome & Partial<NoteOutcome>
  /** The catalog key the store must name. */
  key: string
  success: boolean
  /** The ledger's own reason, where the branch carries one. */
  code?: NoteOutcome['code']
}

const CASES: readonly OutcomeCase[] = [
  {
    name: 'a shore day with no actions left',
    take: () => {
      openYard()
      store().decideDay(DayChoice.Land)
      useGameStore.setState({ landActionsLeft: 0 })
      return store().applySqueroWork({
        component: 'hull',
        mode: SqueroWorkMode.Traditional,
        payment: SqueroPaymentMethod.Cash,
      })
    },
    key: 'squero.outcomes.noLandActions',
    success: false,
  },
  {
    name: 'a replacement the yard will not finance',
    take: () => {
      // At the distrusted floor the yard stops lending, per §5.14's "Credit 0".
      openYard({ gear: 10, squeroRep: 0 })
      return store().applySqueroWork({
        component: 'gear',
        mode: SqueroWorkMode.Traditional,
        payment: SqueroPaymentMethod.Credit,
      })
    },
    key: 'squero.outcomes.replaceNoCredit',
    success: false,
  },
  {
    name: 'a replacement on the yard’s own credit',
    take: () => {
      openYard({ gear: 10 })
      return store().applySqueroWork({
        component: 'gear',
        mode: SqueroWorkMode.Traditional,
        payment: SqueroPaymentMethod.Credit,
      })
    },
    key: 'squero.outcomes.replaceOnCredit',
    success: true,
  },
  {
    name: 'a replacement with an empty chest',
    take: () => {
      openYard({ gear: 10, cash: 0 })
      return store().applySqueroWork({
        component: 'gear',
        mode: SqueroWorkMode.Traditional,
        payment: SqueroPaymentMethod.Cash,
      })
    },
    key: 'squero.outcomes.replaceNoFunds',
    success: false,
  },
  {
    name: 'a replacement paid for',
    take: () => {
      openYard({ gear: 10 })
      return store().applySqueroWork({
        component: 'gear',
        mode: SqueroWorkMode.Traditional,
        payment: SqueroPaymentMethod.Cash,
      })
    },
    key: 'squero.outcomes.replaced',
    success: true,
  },
  {
    name: 'a mend the yard will not finance',
    take: () => {
      openYard({ squeroRep: 0 })
      return store().applySqueroWork({
        component: 'hull',
        mode: SqueroWorkMode.Traditional,
        payment: SqueroPaymentMethod.Credit,
      })
    },
    key: 'squero.outcomes.repairNoCredit',
    success: false,
  },
  {
    name: 'a mend on credit',
    take: () => {
      openYard()
      return store().applySqueroWork({
        component: 'hull',
        mode: SqueroWorkMode.Traditional,
        payment: SqueroPaymentMethod.Credit,
      })
    },
    key: 'squero.outcomes.repairOnCredit',
    success: true,
  },
  {
    name: 'a mend with an empty chest',
    take: () => {
      openYard({ cash: 0 })
      return store().applySqueroWork({
        component: 'hull',
        mode: SqueroWorkMode.Traditional,
        payment: SqueroPaymentMethod.Cash,
      })
    },
    key: 'squero.outcomes.repairNoFunds',
    success: false,
  },
  {
    name: 'a mend paid for',
    take: () => {
      openYard()
      return store().applySqueroWork({
        component: 'hull',
        mode: SqueroWorkMode.Traditional,
        payment: SqueroPaymentMethod.Cash,
      })
    },
    key: 'squero.outcomes.repaired',
    success: true,
  },
  {
    name: 'an engine in an era that cannot carry one',
    take: () => {
      openYard({ era: 'e1' })
      return store().installBoatEngine(SqueroWorkMode.Traditional)
    },
    key: 'squero.outcomes.engineWrongEra',
    success: false,
  },
  {
    name: 'an engine she already carries',
    take: () => {
      openYard({ hasEngine: true })
      return store().installBoatEngine(SqueroWorkMode.Traditional)
    },
    key: 'squero.outcomes.engineAlreadyFitted',
    success: false,
  },
  {
    name: 'an engine nothing can pay for',
    take: () => {
      openYard({ cash: 0 })
      return store().installBoatEngine(SqueroWorkMode.Traditional)
    },
    key: 'squero.outcomes.engineNoFunds',
    success: false,
  },
  {
    name: 'an engine fitted',
    take: () => {
      openYard()
      return store().installBoatEngine(SqueroWorkMode.Traditional)
    },
    key: 'squero.outcomes.engineFitted',
    success: true,
  },
  {
    name: 'a note that is not in the ledger',
    take: () => {
      openYard({ era: 'e1' })
      return store().payNoteEarly('no-such-note')
    },
    key: 'logbook.accounts.notFound',
    success: false,
    code: 'not_found',
  },
  {
    name: 'a note the chest cannot cover',
    take: () => {
      openYard({ era: 'e1' })
      const note = store().game.notes[0]!
      useGameStore.setState({ game: { ...store().game, cash: note.amount - 1 } })
      return store().payNoteEarly(note.id)
    },
    key: 'logbook.accounts.insufficientFunds',
    success: false,
    code: 'insufficient_funds',
  },
  {
    name: 'a note paid off early',
    take: () => {
      openYard({ era: 'e1' })
      const note = store().game.notes[0]!
      useGameStore.setState({ game: { ...store().game, cash: note.amount + 100 } })
      return store().payNoteEarly(note.id)
    },
    key: 'logbook.accounts.paidSuccess',
    success: true,
    code: 'paid_success',
  },
]

/**
 * The first button whose label starts with `label`.
 *
 * Read through the accessible name rather than `textContent`: `Button` renders
 * a Material Symbols icon first, and its ligature (`payments`) is a text node
 * inside the button even though it is `aria-hidden` and not part of the label.
 */
function buttonLabelled(label: string): HTMLElement {
  const [match] = screen.getAllByRole('button', {
    name: (accessibleName) => accessibleName.startsWith(label),
  })

  if (!match) {
    throw new Error(`no button labelled "${label}" is on screen`)
  }

  return match
}

/** The catalog's own line, with the rule's own numbers put into it. */
function ledgerLine(lang: Language, path: string, params: Record<string, string>): string {
  return Object.entries(params).reduce(
    (text, [key, value]) => text.replaceAll(`%{${key}}`, value),
    requiredCatalogString(lang, path),
  )
}

describe('the results the store hands back', () => {
  it.each(CASES)('$name names its line by key', (testCase) => {
    const outcome = testCase.take()

    expect(outcome.success, testCase.name).toBe(testCase.success)
    expect(outcome.messageKey, testCase.name).toBe(testCase.key)
    expect(outcome.code, testCase.name).toBe(testCase.code)

    // Prose from the store is the regression this guard exists for: a sentence
    // here is a sentence that never changes language.
    expect(outcome, testCase.name).not.toHaveProperty('message')

    const lines = LANGUAGES.map((lang) => {
      // Read the catalog itself: `translate` falls back to English, so a key
      // that only one catalog carries would still read as translated.
      const source = requiredCatalogString(lang, testCase.key)

      expect(source.trim().length, `${testCase.key} is empty in ${lang}`).toBeGreaterThan(0)

      const line = formatOutcome(lang, outcome)

      // Every placeholder the key declares was filled from the outcome's params:
      // a missing `coins` or `mode` is visible, not silently blank.
      expect(line, `${testCase.key} in ${lang}`).not.toContain('%{')

      return line
    })

    // A line that reads the same in two languages is a key one catalog never
    // received, showing the same fallback over and over.
    expect(new Set(lines).size, `${testCase.name}: ${lines.join(' | ')}`).toBe(LANGUAGES.length)
  })

  it('keeps every yard line present, non-blank and actually translated', () => {
    for (const lang of LANGUAGES) {
      for (const [path, value] of catalogLeaves(
        getCatalog(lang).squero.outcomes,
        'squero.outcomes',
      )) {
        expect(value.trim().length, `${path} is empty in ${lang}`).toBeGreaterThan(0)
      }
    }

    // The whole namespace, not only the lines a branch reaches today: a line
    // added for one language and copied from the English for the others fails
    // here before any screen shows it.
    const paths = catalogLeaves(getCatalog(Language.EN).squero.outcomes, 'squero.outcomes').map(
      ([path]) => path,
    )

    for (const path of paths) {
      const variants = LANGUAGES.map((lang) => requiredCatalogString(lang, path))

      expect(new Set(variants).size, `${path}: ${variants.join(' | ')}`).toBe(LANGUAGES.length)
    }
  })
})

describe('the lines the screens draw', () => {
  it('shows a yard result in the language the player is reading', async () => {
    for (const lang of LANGUAGES) {
      openYard()
      store().setLanguage(lang)

      const view = render(<SqueroScreen initialTab={SqueroTab.Repairs} />)
      await userEvent.click(
        buttonLabelled(requiredCatalogString(lang, 'squero.diagnostics.repairBtn')),
      )

      // A traditional mend of the ten points the diagnostic card quotes.
      const expected = ledgerLine(lang, 'squero.outcomes.repaired', {
        mode: requiredCatalogString(lang, 'squero.workModes.traditional'),
        points: '10',
      })

      expect(screen.getByText(expected), `the yard line in ${lang}`).toBeTruthy()
      view.unmount()
    }
  })

  it('shows the engine install in the language the player is reading', async () => {
    for (const lang of LANGUAGES) {
      openYard()
      store().setLanguage(lang)

      const view = render(<SqueroScreen initialTab={SqueroTab.Repairs} />)
      await userEvent.click(
        buttonLabelled(requiredCatalogString(lang, 'squero.diagnostics.engineInstallBtn')),
      )

      expect(
        screen.getByText(requiredCatalogString(lang, 'squero.outcomes.engineFitted')),
        `the engine line in ${lang}`,
      ).toBeTruthy()
      view.unmount()
    }
  })

  it('shows the ledger result in the language the player is reading', async () => {
    for (const lang of LANGUAGES) {
      openYard({ era: 'e1' })
      const note = store().game.notes[0]!
      useGameStore.setState({ game: { ...store().game, cash: note.amount + 100 } })
      store().setLanguage(lang)

      const view = render(<LogbookScreen initialTab={LogbookTab.Accounts} />)
      await userEvent.click(
        buttonLabelled(requiredCatalogString(lang, 'logbook.accounts.payEarlyBtn')),
      )

      const paid = requiredCatalogString(lang, 'logbook.accounts.paidSuccess')

      expect(screen.getByText(paid), `the ledger line in ${lang}`).toBeTruthy()

      // And no other language's copy of it is left on screen.
      for (const other of LANGUAGES) {
        if (other === lang) {
          continue
        }

        expect(
          screen.queryByText(requiredCatalogString(other, 'logbook.accounts.paidSuccess')),
          `${other} text is still on screen`,
        ).toBeNull()
      }

      view.unmount()
    }
  })
})
