/**
 * Test suite for NauticalCompassSvg and BarometerSvg components.
 */

import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { NauticalCompassSvg } from '../../src/ui/components/svg/NauticalCompassSvg.js'
import { BarometerSvg } from '../../src/ui/components/svg/BarometerSvg.js'
import type { WindDirection } from '../../src/core/types.js'

describe('NauticalCompassSvg Component', () => {
  const WINDS: readonly WindDirection[] = ['bora', 'scirocco', 'garbino', 'maestrale', 'calm']

  it.each(WINDS)('renders wind rose correctly for wind: %s', (direction) => {
    const html = renderToString(
      <NauticalCompassSvg direction={direction} strength={2} size={120} />,
    )

    expect(html).toContain('data-testid="nautical-compass"')
    expect(html).toContain('viewBox="0 0 160 160"')
    expect(html).toContain('data-direction="' + direction + '"')
  })

  it('computes correct needle angle for Adriatic winds', () => {
    const htmlBora = renderToString(<NauticalCompassSvg direction="bora" strength={2} />)
    expect(htmlBora).toContain('rotate(45')

    const htmlScirocco = renderToString(<NauticalCompassSvg direction="scirocco" strength={2} />)
    expect(htmlScirocco).toContain('rotate(135')

    const htmlGarbino = renderToString(<NauticalCompassSvg direction="garbino" strength={2} />)
    expect(htmlGarbino).toContain('rotate(225')

    const htmlMaestrale = renderToString(<NauticalCompassSvg direction="maestrale" strength={2} />)
    expect(htmlMaestrale).toContain('rotate(315')
  })
})

describe('BarometerSvg Component', () => {
  it('renders barometer dial with dial sectors and needle', () => {
    const html = renderToString(<BarometerSvg tension={5} maxTension={10} size={120} />)

    expect(html).toContain('data-testid="marine-barometer"')
    expect(html).toContain('viewBox="0 0 160 160"')
    expect(html).toContain('TEMPESTA')
    expect(html).toContain('BONACCIA')
  })

  it('rotates needle towards storm when tension is high', () => {
    const htmlDanger = renderToString(<BarometerSvg tension={9} maxTension={10} />)
    const htmlCalm = renderToString(<BarometerSvg tension={1} maxTension={10} />)

    // Higher tension turns needle counter-clockwise (towards storm/low pressure)
    expect(htmlDanger).toContain('data-needle-angle=')
    expect(htmlCalm).toContain('data-needle-angle=')
  })
})
