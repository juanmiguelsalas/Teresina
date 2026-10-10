/**
 * Test suite for FishArtSvg component.
 * Verifies rendering of all 14 Adriatic marine species.
 */

import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { FishArtSvg, FishSvgSize } from '../../src/ui/components/svg/FishArtSvg.js'
import type { SpeciesId } from '../../src/core/types.js'

const ALL_SPECIES: readonly SpeciesId[] = [
  'mixed_fish',
  'anchovy',
  'sardine',
  'cuttlefish',
  'mantis_shrimp',
  'red_mullet',
  'hake',
  'musky_octopus',
  'squid',
  'prawn',
  'sole',
  'turbot',
  'striped_venus',
  'smooth_clam',
]

describe('FishArtSvg Component', () => {
  it.each(ALL_SPECIES)('renders valid SVG for species: %s', (speciesId) => {
    const html = renderToString(<FishArtSvg speciesId={speciesId} size={FishSvgSize.Medium} />)

    expect(html).toContain('<svg')
    expect(html).toContain(`data-species="${speciesId}"`)
    expect(html).toContain('viewBox="0 0 120 60"')
  })

  it('applies custom className and size variations', () => {
    const htmlSm = renderToString(
      <FishArtSvg
        speciesId="red_mullet"
        size={FishSvgSize.Small}
        className="custom-marine-class"
      />,
    )
    expect(htmlSm).toContain('custom-marine-class')
    expect(htmlSm).toContain('w-8 h-4')

    const htmlLg = renderToString(<FishArtSvg speciesId="turbot" size={FishSvgSize.Large} />)
    expect(htmlLg).toContain('w-28 h-14')
  })
})
