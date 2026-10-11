/**
 * Style system contract: the shared stylesheet defines the component
 * classes every screen composes, and holds no legacy desk tokens.
 */

import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { compileCss, ruleOffset } from '../helpers/compile-css.js'
import { contrastRatio, MIN_TEXT_CONTRAST, MIN_UI_CONTRAST, token } from '../helpers/contrast.js'

const STYLES_PATH = path.resolve(__dirname, '../../src/styles.css')

const REQUIRED_CLASSES = [
  'app-shell',
  'topnav',
  'topnav-tabs',
  'topnav-tab',
  'page',
  'card',
  'btn',
  'btn-primary',
  'btn-secondary',
  'chip',
  'meter',
  'canvas-viewport',
  'hotspot',
  'overlay',
  'modal',
]

const LEGACY_TOKENS = ['--desk-', '--parchment', '--brass', '--wax', "[data-theme='night']"]

describe('CSS style contract', () => {
  const css = fs.readFileSync(STYLES_PATH, 'utf-8')

  it.each(REQUIRED_CLASSES)('defines .%s', (name) => {
    expect(css).toMatch(new RegExp(`\\.${name}\\s*[{,:\\[]`))
  })

  it.each(LEGACY_TOKENS)('has no legacy token %s', (token) => {
    expect(css).not.toContain(token)
  })
})

describe('CSS cascade and accessibility (audit)', () => {
  const ICON_RULE = '.material-symbols-outlined'
  const ICON_SIZE_UTILITY = '.text-\\[16px\\]'

  /** Declarations of every rule whose selector list contains `selector` exactly. */
  const ruleBody = (css: string, selector: RegExp): string => {
    const rules = css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^}]*)\}/g)
    const exact = new RegExp(`(^|,)\\s*${selector.source}\\s*(,|$)`)
    let body = ''

    for (const [, selectors = '', declarations = ''] of rules) {
      if (exact.test(selectors.trim())) {
        body += declarations
      }
    }

    return body
  }

  it('emits the icon base rule before size utilities so text-[Npx] wins', async () => {
    const css = await compileCss()

    expect(ruleOffset(css, ICON_RULE)).toBeGreaterThan(-1)
    expect(ruleOffset(css, ICON_SIZE_UTILITY)).toBeGreaterThan(-1)
    expect(ruleOffset(css, ICON_RULE)).toBeLessThan(ruleOffset(css, ICON_SIZE_UTILITY))
  })

  it('declares standard font-feature-settings on icon base', async () => {
    const css = await compileCss()

    const body = ruleBody(css, /\.material-symbols-outlined/)
    expect(body).toMatch(/(?:^|;)\s*font-feature-settings:/)
  })

  it('styles the selected hotspot', async () => {
    const css = await compileCss()

    expect(css).toMatch(/\.hotspot\[aria-pressed=['"]?true['"]?\]/)
  })

  it('keeps form-control borders at 3:1 or better', () => {
    expect(
      contrastRatio(token('outline'), token('surface-container-lowest')),
    ).toBeGreaterThanOrEqual(MIN_UI_CONTRAST)

    const css = fs.readFileSync(STYLES_PATH, 'utf-8')
    const field = css.match(/\.field\s*\{\s*@apply([^;]*);/)?.[1] ?? ''

    expect(field).toContain('border-outline ')
    expect(field).not.toContain('border-outline-variant')
  })

  it('wraps .row so headers survive narrow viewports', async () => {
    const css = await compileCss()

    expect(ruleBody(css, /\.row/)).toContain('flex-wrap: wrap')
  })

  it('animates interactive cards by colour only', async () => {
    const css = await compileCss()

    const body = ruleBody(css, /\.card-interactive/)

    expect(body).toContain('transition-property')
    expect(body).not.toContain('transition-property: all')
  })

  it.each([
    ['on-surface-variant', 'surface-container'],
    ['outline', 'surface-container'],
    ['primary', 'primary-fixed'],
    ['on-primary', 'primary-container'],
    ['on-error-container', 'error-container'],
  ])('text %s on %s meets 4.5:1', (fg, bg) => {
    expect(contrastRatio(token(fg), token(bg))).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST)
  })

  it('applies dyslexia line-height to sized text, not only the body', async () => {
    const css = await compileCss()

    expect(css).toMatch(/\[data-dyslexia\][^{]*:where\([^)]*\)[^{]*\{[^}]*line-height:\s*1\.7/)
  })

  it('drives spacing from variables so compact density reaches every component', async () => {
    const css = await compileCss()

    expect(css).toMatch(/:root[^{]*\{[^}]*--space-md:/)
    expect(css).toMatch(/\[data-density=['"]?compact['"]?\][^{]*\{[^}]*--space-md:/)
    expect(ruleBody(css, /\.card/)).toContain('var(--space-md)')
  })

  it('shows the KPI strip at every width', async () => {
    const css = await compileCss()

    expect(ruleBody(css, /\.topnav-kpis/)).not.toContain('display: none')
  })

  it('offsets the page by the measured nav height', async () => {
    const css = await compileCss()

    expect(ruleBody(css, /\.page/)).toContain('var(--topnav-h')
  })

  it('caps footer content width like the page', async () => {
    const css = await compileCss()

    expect(ruleBody(css, /\.app-footer-inner/)).toContain('max-width')
  })

  it('sizes the shell by the dynamic viewport', async () => {
    const css = await compileCss()

    expect(ruleBody(css, /\.app-shell/)).toContain('100dvh')
  })
})
