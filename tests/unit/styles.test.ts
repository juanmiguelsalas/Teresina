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

  it('defines responsive header, drawer, and strip classes', () => {
    expect(css).toMatch(/\.toggles\s*\{/)
    expect(css).toMatch(/\.header-bar-inner\s*\{/)
    expect(css).toMatch(/\.header-resources\s*\{/)
    expect(css).toMatch(/\.logbook-drawer\s*\{/)
    expect(css).toMatch(/\.logbook-backdrop\s*\{/)
    expect(css).toMatch(/\.logbook-tabs\s*\{/)
    expect(css).toMatch(/\.panel\s*\{/)
    expect(css).toMatch(/\.sea-blocks-strip\s*\{/)
  })
})
