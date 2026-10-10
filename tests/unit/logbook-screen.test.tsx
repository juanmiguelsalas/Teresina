/**
 * Component and markup tests for LogbookScreen orchestrator and all subtabs.
 */

import { beforeEach, describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { LogbookScreen, LogbookTab } from '../../src/ui/screens/LogbookScreen.js'
import { useGameStore } from '../../src/app/store.js'
import { Language } from '../../src/i18n/types.js'

describe('LogbookScreen component rendering', () => {
  beforeEach(() => {
    useGameStore.getState().initGame('test-logbook-ui', 'e1')
    useGameStore.getState().setLanguage(Language.ES)
  })

  it('renders Today tab with date, treasury and stats', () => {
    const html = renderToString(<LogbookScreen initialTab={LogbookTab.Today} />)
    expect(html).toContain('Jornada Actual')
    expect(html).toContain('E1')
  })

  it('renders Chronicle tab with filters and entries timeline', () => {
    useGameStore.getState().addLogReflection('Anotación de prueba para la bitácora.')
    const html = renderToString(<LogbookScreen initialTab={LogbookTab.Chronicle} />)

    expect(html).toContain('Cuaderno de Bitácora')
    expect(html).toContain('Anotación de prueba para la bitácora.')
  })

  it('renders Accounts tab with debts and cash', () => {
    const html = renderToString(<LogbookScreen initialTab={LogbookTab.Accounts} />)
    expect(html).toContain('Tesorería y Letras')
    expect(html).toContain('Letras de Cambio')
  })

  it('renders Boat tab with condition meters, scars and heirloom', () => {
    const html = renderToString(<LogbookScreen initialTab={LogbookTab.Boat} />)
    expect(html).toContain('Estado de la Embarcación')
    expect(html).toContain('Cicatrices del Mar y el Tiempo')
    expect(html).toContain('Reliquia Familiar a Bordo')
  })

  it('renders Family tab with morale, crew and inheritance', () => {
    const html = renderToString(<LogbookScreen initialTab={LogbookTab.Family} />)
    expect(html).toContain('Familia y Tripulación')
    expect(html).toContain('Trasmissione Tradizioni')
  })

  it('renders Reputation tab with factions and paranza partnership', () => {
    const html = renderToString(<LogbookScreen initialTab={LogbookTab.Reputation} />)
    expect(html).toContain('Prestigio en el Pueblo')
    expect(html).toContain('Sociedad a la Paranza')
  })

  it('renders in English when language is EN', () => {
    useGameStore.getState().setLanguage(Language.EN)
    const html = renderToString(<LogbookScreen initialTab={LogbookTab.Today} />)
    expect(html).toContain('Current Journey')
    expect(html).toContain('E1')
  })
})
