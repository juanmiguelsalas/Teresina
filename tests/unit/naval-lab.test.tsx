/**
 * Naval Lab era ranges and the destructive "Launch era" action.
 *
 * Two claims the audit found broken:
 *
 *  1. The era cards carried literal spans (`e3 1966–2003`, `e4 1975–2003`) that
 *     contradicted balance.json and overlapped each other. They are read from
 *     balance.json now, so a change to §6's table moves the label with it.
 *  2. "Launch Campaign in This Era" does not jump to an era: it builds a new
 *     campaign, discarding the voyage in progress and overwriting the dawn
 *     autosave. One click behind a native dialog made that easy to trigger by
 *     accident, so the reset is two steps that name the loss before it happens.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { useGameStore } from '../../src/app/store.js'
import { eraEndYear, eraStartYear } from '../../src/core/balance.js'
import { Language, translate } from '../../src/i18n/index.js'
import { NavalLabScreen } from '../../src/ui/screens/NavalLabScreen.js'

const ERA_IDS = ['e1', 'e2', 'e3', 'e4'] as const

const span = (era: (typeof ERA_IDS)[number]): string =>
  `${eraStartYear(era)} – ${eraEndYear(era, 3)}`

describe('Naval Lab era ranges come from balance.json', () => {
  beforeEach(() => {
    useGameStore.getState().initGame('naval-lab', 'e1')
    useGameStore.getState().setLanguage(Language.EN)
  })

  it('labels every era card with the span balance.json gives it', () => {
    const { container } = render(<NavalLabScreen />)
    const text = container.textContent ?? ''

    for (const era of ERA_IDS) {
      expect(text, era).toContain(span(era))
    }
  })

  it('leaves no overlap between consecutive eras, which the literals had', () => {
    for (let i = 1; i < ERA_IDS.length; i++) {
      const previousEnd = eraEndYear(ERA_IDS[i - 1]!, 3)
      const start = eraStartYear(ERA_IDS[i]!)

      expect(start, `${ERA_IDS[i]} opens after ${ERA_IDS[i - 1]} closes`).toBeGreaterThan(
        previousEnd,
      )
    }
  })
})

describe('Naval Lab "Launch era" cannot discard the voyage in one click', () => {
  beforeEach(() => {
    useGameStore.getState().initGame('naval-lab-launch', 'e1')
    useGameStore.getState().setLanguage(Language.EN)
  })

  it('arms a warning that names what is lost, and resets only on a second click', () => {
    render(<NavalLabScreen />)

    const year = useGameStore.getState().game.date.year
    expect(useGameStore.getState().game.era).toBe('e1')

    // Selecting era III must not touch the campaign in progress.
    fireEvent.click(screen.getByText(translate(Language.EN, 'navalLab.eras.e3.title')))
    expect(useGameStore.getState().game.era).toBe('e1')

    // The launch button only arms the warning: the campaign is still intact and
    // the launch button is no longer the click that would reset it.
    fireEvent.click(
      screen.getByRole('button', { name: translate(Language.EN, 'navalLab.launchEraBtn') }),
    )
    expect(useGameStore.getState().game.era).toBe('e1')
    expect(
      screen.queryByRole('button', { name: translate(Language.EN, 'navalLab.launchEraBtn') }),
    ).toBeNull()

    // The warning says which voyage goes and which era takes its place.
    expect(screen.getByText(translate(Language.EN, 'navalLab.resetWarningTitle'))).toBeDefined()
    expect(document.body.textContent).toContain(
      translate(Language.EN, 'navalLab.resetWarningBody', {
        currentEra: translate(Language.EN, 'navalLab.eras.e1.title'),
        year,
        targetEra: translate(Language.EN, 'navalLab.eras.e3.title'),
      }),
    )
    expect(document.body.textContent).not.toContain('%{')

    // Cancelling keeps the campaign and disarms the warning.
    fireEvent.click(
      screen.getByRole('button', { name: translate(Language.EN, 'navalLab.resetCancelBtn') }),
    )
    expect(useGameStore.getState().game.era).toBe('e1')

    // Arming again and confirming is what actually starts the new campaign.
    fireEvent.click(
      screen.getByRole('button', { name: translate(Language.EN, 'navalLab.launchEraBtn') }),
    )
    fireEvent.click(
      screen.getByRole('button', { name: translate(Language.EN, 'navalLab.resetConfirmBtn') }),
    )
    expect(useGameStore.getState().game.era).toBe('e3')
  })

  it('disarms the warning when the selected era changes', () => {
    render(<NavalLabScreen />)

    fireEvent.click(screen.getByText(translate(Language.EN, 'navalLab.eras.e2.title')))
    fireEvent.click(
      screen.getByRole('button', { name: translate(Language.EN, 'navalLab.launchEraBtn') }),
    )
    expect(screen.getByText(translate(Language.EN, 'navalLab.resetWarningTitle'))).toBeDefined()

    // A warning armed for era II must not stay armed for era III.
    fireEvent.click(screen.getByText(translate(Language.EN, 'navalLab.eras.e3.title')))
    expect(screen.queryByText(translate(Language.EN, 'navalLab.resetWarningTitle'))).toBeNull()

    // ...and the only way back to the reset is the launch button again.
    expect(useGameStore.getState().game.era).toBe('e1')
  })
})
