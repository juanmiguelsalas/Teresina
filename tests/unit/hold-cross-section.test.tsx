/**
 * Test suite for HoldCrossSectionSvg component.
 */

import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { HoldCrossSectionSvg } from '../../src/ui/components/svg/HoldCrossSectionSvg.js'
import type { SortieCrate } from '../../src/core/types.js'

describe('HoldCrossSectionSvg Component', () => {
  const SAMPLE_CRATES: SortieCrate[] = [
    { cardId: 'c1', species: 'anchovy', size: 'M', value: 3 },
    { cardId: 'c2', species: 'red_mullet', size: 'L', value: 7 },
    { cardId: 'c3', species: 'sole', size: 'S', value: 12 },
  ]

  it('renders boat hull cross section with hold slots and crates', () => {
    const html = renderToString(<HoldCrossSectionSvg crates={SAMPLE_CRATES} capacity={6} />)

    expect(html).toContain('data-testid="hold-cross-section"')
    expect(html).toContain('viewBox="0 0 240 120"')
    expect(html).toContain('3 / 6')
    expect(html).toContain('data-crate-species="anchovy"')
    expect(html).toContain('data-crate-species="red_mullet"')
    expect(html).toContain('data-crate-species="sole"')
  })

  it('displays full hold warning when hold reaches capacity', () => {
    const fullCrates: SortieCrate[] = [
      ...SAMPLE_CRATES,
      { cardId: 'c4', species: 'sardine', size: 'M', value: 3 },
      { cardId: 'c5', species: 'turbot', size: 'L', value: 20 },
      { cardId: 'c6', species: 'cuttlefish', size: 'M', value: 6 },
    ]

    const html = renderToString(<HoldCrossSectionSvg crates={fullCrates} capacity={6} />)

    expect(html).toContain('6 / 6')
    expect(html).toContain('STIVA COLMA')
  })
})
