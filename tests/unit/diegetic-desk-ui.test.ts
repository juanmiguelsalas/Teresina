/**
 * Diegetic Nautical Desk UI system contract tests (§12.1, DIEGETIC_DESK_UI_PLAN.md).
 *
 * Verifies that the diegetic tokens, physical material variables,
 * atomic components (BrassButton, ParchmentCard, WaxSealBadge, AnalogDial, SlideRuler),
 * and shell framework meet design requirements.
 */

import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const STYLES_PATH = path.resolve(__dirname, '../../src/styles.css')

describe('Diegetic Nautical Desk CSS Contract', () => {
  const css = fs.readFileSync(STYLES_PATH, 'utf-8')

  it('defines physical material tokens in root', () => {
    expect(css).toContain('--desk-oak:')
    expect(css).toContain('--parchment:')
    expect(css).toContain('--parchment-aged:')
    expect(css).toContain('--leather-strap:')
    expect(css).toContain('--baize-green:')
    expect(css).toContain('--chalkboard-surface:')
    expect(css).toContain('--brass-base:')
    expect(css).toContain('--brass-light:')
    expect(css).toContain('--wax-vermilion-base:')
    expect(css).toContain('--wax-emerald-base:')
    expect(css).toContain('--wax-gold-base:')
  })

  it('defines physical shadow and elevation tokens', () => {
    expect(css).toContain('--shadow-desk-inset:')
    expect(css).toContain('--shadow-paper:')
    expect(css).toContain('--shadow-brass:')
    expect(css).toContain('--shadow-bezel:')
    expect(css).toContain('--shadow-wax:')
  })

  it('defines typography utility classes', () => {
    expect(css).toMatch(/\.font-serif\s*\{/)
    expect(css).toMatch(/\.font-cursive\s*\{/)
    expect(css).toMatch(/\.font-tabular\s*\{/)
  })

  it('defines diegetic component classes', () => {
    expect(css).toMatch(/\.brass-btn\s*\{/)
    expect(css).toMatch(/\.brass-btn-primary\s*\{/)
    expect(css).toMatch(/\.brass-btn-secondary\s*\{/)
    expect(css).toMatch(/\.parchment-card\s*\{/)
    expect(css).toMatch(/\.parchment-standard\s*\{/)
    expect(css).toMatch(/\.parchment-tackle\s*\{/)
    expect(css).toMatch(/\.parchment-chalkboard\s*\{/)
    expect(css).toMatch(/\.wax-seal\s*\{/)
    expect(css).toMatch(/\.wax-seal-vermilion\s*\{/)
    expect(css).toMatch(/\.wax-seal-gold\s*\{/)
    expect(css).toMatch(/\.analog-dial\s*\{/)
    expect(css).toMatch(/\.slide-ruler-container\s*\{/)
  })

  it('defines diegetic shell and header elements', () => {
    expect(css).toContain('.desk-viewport')
    expect(css).toContain('.chip-pouch')
    expect(css).toContain('.chip-chronometer')
    expect(css).toContain('.bottom-brass-rail')
    expect(css).toContain('.drawer-pull-tab')
  })

  it('verifies game screens have migrated away from legacy surface tokens', () => {
    const screensDir = path.resolve(__dirname, '../../src/ui/screens')
    const files = fs.readdirSync(screensDir, { recursive: true }) as string[]

    for (const file of files) {
      if (!file.endsWith('.tsx')) {
        continue
      }
      const content = fs.readFileSync(path.join(screensDir, file), 'utf-8')
      expect(content).not.toContain('bg-surface-container')
      expect(content).not.toContain('border-outline-variant')
    }
  })
})
