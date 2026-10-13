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
 *  3. The hydrodynamic simulator ran on constants the screen wrote itself — a
 *     top speed per era, a 40-knot scale, a trawl-efficiency percentage. What it
 *     shows now is the sea table's own output, and these tests hold the render
 *     to `travelCost` / `haulDrawCount` / `stormDamage` rather than to literals.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { useGameStore } from '../../src/app/store.js'
import { BLOCKS_PER_DAY, eraEndYear, eraStartYear } from '../../src/core/balance.js'
import { ZONES, haulDrawCount } from '../../src/core/sea/catch.js'
import { stormDamage, travelCost } from '../../src/core/sea/weather.js'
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

describe('Naval Lab bench reads the sea table, not the screen', () => {
  beforeEach(() => {
    useGameStore.getState().initGame('naval-lab-bench', 'e1')
    useGameStore.getState().setLanguage(Language.EN)
  })

  /**
   * The text of the row carrying `label`.
   *
   * Read row by row rather than off the whole card: several of these figures
   * appear twice on the screen (the reserve note names the same three blocks as
   * the crossing row does), so a `toContain` over the card would pass while the
   * row itself showed something else.
   */
  const rowWith = (root: HTMLElement, label: string): string => {
    const row = [...root.querySelectorAll<HTMLElement>('.row-divided, .row')].find((el) =>
      el.textContent?.includes(label),
    )
    return row?.textContent ?? ''
  }

  it('shows the blocks, the cards and the storm damage the core computes', () => {
    const { container } = render(<NavalLabScreen />)

    // The bench opens on bora 2 at the close ground, sails sound, no engine.
    const opts = { engine: false, sailing: true, sailPenaltyBlocks: 0 }
    const wind = { direction: 'bora', strength: 2 } as const
    const distance = ZONES.sotto_costa.distance
    const out = distance * travelCost(wind, 'out', opts).blocks
    const back = distance * travelCost(wind, 'back', opts).blocks
    const blocks = translate(Language.EN, 'common.blocks')

    expect(rowWith(container, translate(Language.EN, 'navalLab.blocksPerUnitLabel'))).toContain(
      `${out} / ${back}`,
    )
    expect(rowWith(container, translate(Language.EN, 'navalLab.crossingLabel'))).toContain(
      `${out + back} ${blocks}`,
    )
    expect(rowWith(container, translate(Language.EN, 'navalLab.fishingLabel'))).toContain(
      `${BLOCKS_PER_DAY - out - back} / ${BLOCKS_PER_DAY}`,
    )
    expect(rowWith(container, translate(Language.EN, 'navalLab.haulCardsLabel'))).toContain(
      String(haulDrawCount({ zone: 'sotto_costa', gear: 90, paired: false, fogPenalty: 0 })),
    )

    const damage = stormDamage({ wind, lighten: false, escort: false, duringHaul: false })
    expect(rowWith(container, translate(Language.EN, 'navalLab.safetyIndex'))).toContain(
      String(damage.total),
    )

    // §5.3.3's blocks and §5.2.4's damage are the units the rules use; the
    // screen used to report knots and a safety percentage instead.
    expect(container.textContent ?? '').not.toMatch(/knots?|nodi|nudos/i)
  })

  it('follows the card the bench is set to', () => {
    const { container } = render(<NavalLabScreen />)

    // Reveal the strength-3 bora: one more block a unit and stormier weather.
    // The button carries the deck's count of the card, hence the loose match.
    fireEvent.click(screen.getByRole('button', { name: /^Bora 3/ }))

    const wind = { direction: 'bora', strength: 3 } as const
    const opts = { engine: false, sailing: true, sailPenaltyBlocks: 0 }
    const distance = ZONES.sotto_costa.distance
    const out = distance * travelCost(wind, 'out', opts).blocks
    const back = distance * travelCost(wind, 'back', opts).blocks

    expect(rowWith(container, translate(Language.EN, 'navalLab.blocksPerUnitLabel'))).toContain(
      `${out} / ${back}`,
    )
    expect(rowWith(container, translate(Language.EN, 'navalLab.safetyIndex'))).toContain(
      String(stormDamage({ wind, lighten: false, escort: false, duringHaul: false }).total),
    )
  })
})
