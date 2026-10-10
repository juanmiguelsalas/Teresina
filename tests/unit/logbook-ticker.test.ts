/**
 * Tests for sea sortie logbook ticker localization.
 */

import { describe, expect, it } from 'vitest'
import { Language, formatLogEvent } from '../../src/i18n/index.js'
import type { EmittedEvent } from '../../src/core/types.js'

describe('logbook ticker localization', () => {
  it('translates travel events across languages without raw tokens', () => {
    const travelOut: EmittedEvent = {
      type: 'TRAVEL',
      direction: 'out',
      blocks: 1,
      wind: { direction: 'scirocco', strength: 1 },
    }

    const esText = formatLogEvent(Language.ES, travelOut)
    const itText = formatLogEvent(Language.IT, travelOut)
    const enText = formatLogEvent(Language.EN, travelOut)

    expect(esText).toContain('caladero')
    expect(esText).not.toBe('TRAVEL')

    expect(itText).toContain('pesca')
    expect(itText).not.toBe('TRAVEL')

    expect(enText).toContain('fishing ground')
    expect(enText).not.toBe('TRAVEL')
  })

  it('translates haul and tension events accurately', () => {
    const tensionEvent: EmittedEvent = {
      type: 'TENSION_CHANGED',
      tension: 5,
      delta: 1,
    }

    const esTension = formatLogEvent(Language.ES, tensionEvent)
    expect(esTension).toContain('Tensión')
    expect(esTension).toContain('5')
    expect(esTension).not.toBe('TENSION_CHANGED')

    const haulEvent: EmittedEvent = {
      type: 'HAUL_DRAWN',
      cards: [],
      block: 2,
    }

    const esHaul = formatLogEvent(Language.ES, haulEvent)
    expect(esHaul).toContain('Redes')
    expect(esHaul).not.toBe('HAUL_DRAWN')
  })

  it('renders localized ticker text in SeaTableScreen component', async () => {
    const React = await import('react')
    const { renderToString } = await import('react-dom/server')
    const { SeaTableScreen } = await import('../../src/ui/screens/SeaTableScreen.js')
    const { DayChoice, useGameStore } = await import('../../src/app/store.js')

    useGameStore.getState().initGame('test-sea-ticker', 'e1')
    useGameStore.getState().setLanguage(Language.ES)
    useGameStore.getState().decideDay(DayChoice.Sea)
    useGameStore.getState().prepSortie({
      zone: 'sotto_costa',
      crew: ['bepi', 'nina'],
      paired: false,
      provisions: 'standard',
      fuel: 0,
    })

    useGameStore.setState({
      emitted: [
        {
          type: 'TRAVEL',
          direction: 'out',
          blocks: 1,
          wind: { direction: 'garbino', strength: 1 },
        },
      ],
    })

    const html = renderToString(React.createElement(SeaTableScreen))
    expect(html).toContain('Diario de Maniobras')
    expect(html).toContain('caladero')
    expect(html).not.toContain('TRAVEL')
  })
})
