/**
 * Style system and CSS contract tests.
 *
 * Verifies that src/styles.css contains required utility and component classes
 * used by game screens, aliases legacy variables, and maintains palette integrity.
 */

import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const STYLES_PATH = path.resolve(__dirname, '../../src/styles.css')

describe('CSS Style Contract', () => {
  const css = fs.readFileSync(STYLES_PATH, 'utf-8')

  it('defines required layout utility classes', () => {
    expect(css).toMatch(/\.flex\s*\{/)
    expect(css).toMatch(/\.grid\s*\{/)
  })

  it('defines required game shell and screen classes', () => {
    expect(css).toMatch(/\.game-shell\s*\{/)
    expect(css).toMatch(/\.main-content\s*\{/)
    expect(css).toMatch(/\.title-screen\s*\{/)
  })

  it('defines required button and chip classes', () => {
    expect(css).toMatch(/\.btn\s*\{/)
    expect(css).toMatch(/\.btn-primary\s*\{/)
    expect(css).toMatch(/\.chip\s*\{/)
    expect(css).toMatch(/\.panel-surface\s*\{/)
  })

  it('defines required component variables', () => {
    expect(css).toContain('--border:')
    expect(css).toContain('--radius-panel:')
    expect(css).toContain('--radius-chip:')
    expect(css).toContain('--surface-raised:')
    expect(css).toContain('--terracotta:')
    expect(css).toContain('--sea-green:')
  })

  it('defines PixiStage utility classes', () => {
    expect(css).toMatch(/\.w-full\s*\{/)
    expect(css).toMatch(/\.h-full\s*\{/)
    expect(css).toMatch(/\.overflow-hidden\s*\{/)
  })

  it('defines responsive cockpit layout classes', () => {
    expect(css).toMatch(/\.cockpit-grid\s*\{/)
    expect(css).toMatch(/\.cockpit-main\s*\{/)
    expect(css).toMatch(/\.cockpit-sidebar\s*\{/)
    expect(css).toMatch(/\.canvas-viewport\s*\{/)
  })

  it('defines responsive breakpoint queries', () => {
    expect(css).toContain('@media (min-width: 1024px)')
    expect(css).toContain('@media (min-width: 768px) and (max-width: 1023px)')
    expect(css).toContain('@media (max-width: 767px)')
  })

  it('activates container queries on panel elements', () => {
    expect(css).toMatch(/\.panel\s*\{[^}]*container:\s*panel\s*\/\s*inline-size/)
  })

  it('provides day theme overrides for desk materials', () => {
    expect(css).toContain("[data-theme='day']")
    const dayBlockMatch = css.match(/\[data-theme='day'\]\s*\{([^}]+)\}/)
    expect(dayBlockMatch).not.toBeNull()
    const dayBlock = dayBlockMatch ? dayBlockMatch[1] : ''
    expect(dayBlock).toContain('--desk-oak-deep:')
    expect(dayBlock).toContain('--leather-strap:')
  })

  it('avoids sub-10px font sizes in component rules', () => {
    // Check that card numbers, night mark, deck slots do not use 0.5em or 0.55em
    expect(css).not.toMatch(/\.card-face-compact\s+\.card-numbers\s*\{[^}]*font-size:\s*0\.5em/)
    expect(css).not.toMatch(/\.block-night-mark\s*\{[^}]*font-size:\s*0\.55em/)
    expect(css).not.toMatch(/\.deck-slot\s*\{[^}]*font-size:\s*0\.55em/)
  })
})
