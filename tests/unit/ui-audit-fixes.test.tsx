import { beforeEach, describe, expect, it, vi } from 'vitest'
import React from 'react'
import { render, screen } from '@testing-library/react'
import { useGameStore } from '../../src/app/store.js'
import { SqueroDiagnostics } from '../../src/ui/screens/squero/SqueroDiagnostics.js'
import { EventModal } from '../../src/ui/components/EventModal.js'
import { HandoverScreen } from '../../src/ui/screens/HandoverScreen.js'
import { EpilogueScreen } from '../../src/ui/screens/EpilogueScreen.js'
import { Language } from '../../src/i18n/types.js'

describe('Game Audit Bug Fixes', () => {
  beforeEach(() => {
    const baseState = useGameStore.getState().game
    useGameStore.setState({
      game: {
        ...baseState,
        boat: {
          ...baseState.boat,
          hasEngine: true,
          condition: {
            ...baseState.boat.condition,
            engine: 70,
          },
        },
      },
    })
    useGameStore.getState().setLanguage(Language.ES)
  })

  it('SqueroDiagnostics delegates engine maintenance with component engine instead of hull', () => {
    const handleSqueroWork = vi.fn()
    const handleRepair = vi.fn()

    render(
      <SqueroDiagnostics
        activePin={null}
        hullCond={80}
        sailCond={80}
        riggingCond={80}
        gearCond={80}
        engineCond={70}
        era="e2"
        onRepair={handleRepair}
        onSqueroWork={handleSqueroWork}
        onOpenSailEditor={() => {}}
      />,
    )

    const maintBtn = screen.getByText(/Mantenimiento Motor|Manutenzione Ordinaria/i)
    maintBtn.click()

    expect(handleSqueroWork).toHaveBeenCalledWith(
      expect.objectContaining({
        component: 'engine',
      }),
    )
  })

  it('EventModal renders cost in coins rather than lire L.', () => {
    useGameStore.setState({
      game: {
        ...useGameStore.getState().game,
        cash: 10,
      },
      pendingEvent: {
        event: {
          id: 'test_event',
          kind: 'story',
          trigger: { phase: 'land' },
          textKey: 'test_text',
          once: false,
          choices: [
            {
              id: 'paid_choice',
              textKey: 'choice_text',
              cost: { cash: 3 },
              effects: [],
            },
          ],
        },
      },
    })

    const { container } = render(<EventModal />)
    expect(container.textContent).not.toContain('-3 L.')
    expect(container.textContent).toMatch(/-3 (M\.|monedas|coins)/i)
  })

  it('HandoverScreen and EpilogueScreen do not display hardcoded English Morale in Spanish', () => {
    const { container: handoverContainer } = render(<HandoverScreen />)
    expect(handoverContainer.textContent).not.toContain('% Morale')

    const { container: epilogueContainer } = render(<EpilogueScreen />)
    expect(epilogueContainer.textContent).not.toContain('% Morale')
  })
})
