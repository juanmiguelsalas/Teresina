/**
 * Style system contract: the shared stylesheet defines the component
 * classes every screen composes, and holds no legacy desk tokens.
 */

import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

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
