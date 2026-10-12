/**
 * A whole day walked in each language, phase by phase.
 *
 * The other localization guards render one screen at a time. This one drives the
 * real day loop through the store — dawn, prep, sea, market, night, a shore day
 * and the season settlement — and reads whatever `App` puts on screen, so a
 * screen that hardcodes Italian or falls back to English fails here even if no
 * per-screen test happens to look at it.
 *
 * Detection works on the DOM's text nodes, not on the container's flattened
 * text. Italian and Spanish glosses are real copy in this project
 * (`Quay (Banchina)`), and a substring scan of the whole screen reads those
 * glosses as a leaked Italian line. Comparing one text node at a time keeps the
 * check exact: a line is in the wrong language only when the node itself is.
 * Icon ligatures are skipped through their `aria-hidden` wrapper.
 *
 * The probe for each phase is a line that phase's screen draws as its own node.
 * Its three translations must differ, or the check could not tell a leak from a
 * translation that coincides across languages; the self-check at the bottom
 * enforces that, so a probe that stops discriminating fails loudly instead of
 * quietly passing.
 */
import { act, render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { App } from '../../src/App.js'
import { DayChoice, useGameStore } from '../../src/app/store.js'
import { Language } from '../../src/i18n/index.js'
import { requiredCatalogString } from '../helpers/catalog.js'

const LANGUAGES = [Language.EN, Language.IT, Language.ES] as const

interface Step {
  /** Phase the store must be in before the probes are read. */
  phase: string
  /** Advances the walk this far; runs inside `act` and may be a no-op. */
  advance: () => void
  /** Lines this phase's screen draws, each as its own text node. */
  probes: string[]
}

const store = (): ReturnType<typeof useGameStore.getState> => useGameStore.getState()

/** Trimmed text of every rendered text node, icon ligatures excluded. */
function renderedTexts(root: HTMLElement): string[] {
  const texts: string[] = []

  const walk = (node: Node): void => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = (node.textContent ?? '').trim()

      if (text !== '') {
        texts.push(text)
      }

      return
    }

    if (node.nodeType !== Node.ELEMENT_NODE) {
      return
    }

    const element = node as HTMLElement

    // `Icon` renders a material-symbols ligature ("nights_stay") that is
    // decorative, not copy.
    if (element.getAttribute('aria-hidden') === 'true') {
      return
    }

    if (element.tagName === 'SCRIPT' || element.tagName === 'STYLE') {
      return
    }

    element.childNodes.forEach(walk)
  }

  root.childNodes.forEach(walk)

  return texts
}

const STEPS: readonly Step[] = [
  {
    phase: 'dawn',
    advance: () => {
      store().initGame('day-walk', 'e1')
    },
    probes: ['dawn.title', 'dawn.goToSea', 'dawn.stayAshore'],
  },
  {
    phase: 'prep',
    advance: () => {
      store().decideDay(DayChoice.Sea)
    },
    probes: ['prep.crewRegisterTitle', 'prep.castOff'],
  },
  {
    phase: 'sea',
    advance: () => {
      store().prepSortie({
        zone: 'sotto_costa',
        crew: ['bepi', 'nina'],
        paired: false,
        provisions: 'standard',
        fuel: 0,
      })
    },
    probes: ['sea.haulNets', 'sea.returnToPort'],
  },
  {
    phase: 'market',
    advance: () => {
      // The catch the sea table would have landed, and a return past block 8,
      // which is what turns the day over to the market.
      const sortie = store().game.sortie
      if (sortie) {
        sortie.block = 8
        sortie.hold.push({ cardId: 'walk_sardine', species: 'sardine', size: 'M', value: 10 })
      }
      store().stepSea({ type: 'RETURN' })
    },
    // The pescheria opens on the quotation board with the sale on offer; the
    // breakdown only exists after the catch is sold.
    probes: ['market.title', 'market.quotationBoard', 'market.sellCatch'],
  },
  {
    phase: 'night',
    advance: () => {
      store().proceedToNight()
    },
    probes: ['night.title', 'night.sleepBtn'],
  },
  {
    phase: 'dawn',
    advance: () => {
      store().finishDay()
    },
    probes: ['dawn.title', 'dawn.orderHint'],
  },
  {
    phase: 'land',
    advance: () => {
      store().decideDay(DayChoice.Land)
    },
    probes: ['land.title', 'land.endDayBtn', 'land.quayTitle'],
  },
  {
    phase: 'night',
    advance: () => {
      store().proceedToNight()
    },
    probes: ['night.title', 'night.treasuryNightfall'],
  },
  {
    phase: 'settlement',
    advance: () => {
      // The settlement opens when the season's last playable day is closed.
      for (let i = 0; i < 12 && store().game.phase !== 'settlement'; i++) {
        store().finishDay()
      }
    },
    probes: ['settlement.deductionsTitle', 'settlement.ledgerSteps'],
  },
]

const ALL_PROBES = [...new Set(STEPS.flatMap((step) => step.probes))]

describe('a day walked in every language', () => {
  it('draws each phase in the active language and in no other', () => {
    const { container } = render(<App />)

    for (const lang of LANGUAGES) {
      act(() => {
        store().setLanguage(lang)
      })

      for (const step of STEPS) {
        act(step.advance)

        expect(store().game.phase, `${step.phase} was not reached`).toBe(step.phase)

        const texts = renderedTexts(container)
        const problems: string[] = []

        for (const probe of step.probes) {
          const active = requiredCatalogString(lang, probe)

          if (!texts.includes(active)) {
            problems.push(
              `${probe} is drawn in the wrong language (or not at all): "${active}" is missing`,
            )
          }

          for (const other of LANGUAGES) {
            if (other === lang) {
              continue
            }

            const foreign = requiredCatalogString(other, probe)

            if (texts.includes(foreign)) {
              problems.push(`${probe} still shows its ${other} text: "${foreign}"`)
            }
          }
        }

        expect(problems, `${step.phase} while playing in ${lang}`).toEqual([])
      }
    }
  })

  it('probes that read the same in two languages could not catch a leak', () => {
    const notDistinct = ALL_PROBES.filter((probe) => {
      const variants = LANGUAGES.map((lang) => requiredCatalogString(lang, probe))

      return new Set(variants).size !== LANGUAGES.length
    })

    expect(notDistinct).toEqual([])
  })
})
