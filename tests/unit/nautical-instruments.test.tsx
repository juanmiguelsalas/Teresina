/**
 * Accessibility and contract tests for nautical visual instruments.
 */

import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { NauticalBarometer } from '../../src/ui/components/NauticalBarometer.js'
import { CompassRose } from '../../src/ui/components/CompassRose.js'

describe('NauticalBarometer', () => {
  it('exposes accessible meter with clamped tension', () => {
    const { getByRole, rerender } = render(<NauticalBarometer tension={4} />)
    const meter = getByRole('meter')

    expect(meter.getAttribute('aria-valuenow')).toBe('4')
    expect(meter.getAttribute('aria-valuemin')).toBe('0')
    expect(meter.getAttribute('aria-valuemax')).toBe('10')

    rerender(<NauticalBarometer tension={15} />)
    expect(meter.getAttribute('aria-valuenow')).toBe('10')

    rerender(<NauticalBarometer tension={-3} />)
    expect(meter.getAttribute('aria-valuenow')).toBe('0')
  })

  it('indicates storm warning when tension is 7 or higher', () => {
    const { getByText, rerender } = render(<NauticalBarometer tension={6} />)
    expect(getByText('Barometro Marino')).toBeDefined()

    rerender(<NauticalBarometer tension={7} />)
    expect(getByText('Burrasca Imminente')).toBeDefined()
  })
})

describe('CompassRose', () => {
  it('renders active wind label and beaufort strength', () => {
    const { getByRole, getByText } = render(<CompassRose direction="bora" strength={2} />)
    const region = getByRole('region')

    expect(region.getAttribute('aria-label')).toContain('Bora (NE)')
    expect(region.getAttribute('aria-label')).toContain('2B')
    expect(getByText('Bora (NE)')).toBeDefined()
    expect(getByText('2B')).toBeDefined()
  })

  it('handles calm sea condition without crash', () => {
    const { getByRole, getByText } = render(<CompassRose direction="calm" strength={0} />)
    const region = getByRole('region')

    expect(region.getAttribute('aria-label')).toContain('Calma Piatta')
    expect(getByText('Calma Piatta')).toBeDefined()
  })
})
