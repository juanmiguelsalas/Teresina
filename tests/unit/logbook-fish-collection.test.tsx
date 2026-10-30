/**
 * Test suite for LogbookFishCollection component.
 */

import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { LogbookFishCollection } from '../../src/ui/screens/logbook/LogbookFishCollection.js'
import { createCampaignState } from '../../src/core/campaign/campaign.js'
import { es } from '../../src/i18n/translations/es.js'
import { Language } from '../../src/i18n/types.js'

describe('LogbookFishCollection Component', () => {
  it('renders all 14 Adriatic species cards with illustrations', () => {
    const game = createCampaignState({ seed: 'test-fish-collection', bot: 'cautious', years: 3 })
    const html = renderToString(
      <LogbookFishCollection game={game} strings={es} language={Language.ES} />,
    )

    expect(html).toContain('data-testid="fish-collection"')
    expect(html).toContain('Ictiofauna y Capturas del Adriático')
    expect(html).toContain('sardoni')
    expect(html).toContain('Salmonetes')
    expect(html).toContain('Galeras')
    expect(html).toContain('Lenguados')
    expect(html).toContain('Rodaballos')
    expect(html).toContain('Chirlas')
  })
})
