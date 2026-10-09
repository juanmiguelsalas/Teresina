/**
 * Design-system hygiene (audit D, J, K): a type scale, tokens instead of
 * magic numbers, and no dead tokens or classes.
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { compileCss } from '../helpers/compile-css.js'
import { token } from '../helpers/contrast.js'
import tailwindConfig from '../../tailwind.config.js'

const ROOT = path.resolve(__dirname, '../..')
const MIN_FONT_PX = 12
const SCALE_PX = [14, 16, 18, 28, 32, 40]

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      walk(full, out)
      continue
    }
    if (/\.(tsx|css)$/.test(entry.name)) {
      out.push(full)
    }
  }

  return out
}

const files = walk(path.join(ROOT, 'src'))
const sources = files.map((f) => ({
  file: path.relative(ROOT, f),
  text: fs.readFileSync(f, 'utf-8'),
}))
const allText = sources.map((s) => s.text).join('\n')
const configText = fs.readFileSync(path.join(ROOT, 'tailwind.config.js'), 'utf-8')

describe('type scale', () => {
  it('has no font size below 12px', () => {
    const offenders = sources.flatMap(({ file, text }) =>
      [...text.matchAll(/text-\[(\d+)px\]/g)]
        .filter((m) => Number(m[1]) < MIN_FONT_PX)
        .map((m) => `${file}: ${m[0]}`),
    )

    expect(offenders).toEqual([])
  })

  it('uses only scale sizes for pixel font utilities', () => {
    const offenders = sources.flatMap(({ file, text }) =>
      [...text.matchAll(/text-\[(\d+)px\]/g)]
        .filter((m) => Number(m[1]) >= MIN_FONT_PX && !SCALE_PX.includes(Number(m[1])))
        .map((m) => `${file}: ${m[0]}`),
    )

    expect(offenders).toEqual([])
  })

  it('defines heading classes and uses them on h1-h3', async () => {
    const css = await compileCss()
    for (const level of [1, 2, 3, 4]) {
      expect(css).toContain(`.heading-${level}`)
    }

    const offenders = sources.flatMap(({ file, text }) =>
      [...text.matchAll(/<h[123] className="([^"]*)"/g)]
        .filter((m) => /(^|\s)text-(3xl|2xl|xl|lg|base)(\s|$)/.test(m[1] ?? ''))
        .map((m) => `${file}: ${m[0]}`),
    )

    expect(offenders).toEqual([])
  })
})

describe('tokens instead of magic numbers', () => {
  it('has no repeated 1376/768 aspect literal', async () => {
    expect(allText).not.toContain('aspect-[1376/768]')
    expect(await compileCss()).toContain('.aspect-plate')
  })

  it('has no arbitrary viewport or column values', () => {
    expect(allText).not.toContain('max-h-[90vh]')
    expect(allText).not.toMatch(/grid-cols-\[[^\]]*\d+rem/)
    expect(allText).not.toContain('max-w-[1600px]')
  })

  it('uses space tokens, not numeric spacing 1 or 2', () => {
    const offenders = sources.flatMap(({ file, text }) =>
      [...text.matchAll(/(?<![\w-])-?(?:p|px|py|pt|pb|m|mx|my|mt|mb|gap)-[12](?![\w.-])/g)].map(
        (m) => `${file}: ${m[0]}`,
      ),
    )

    expect(offenders).toEqual([])
  })
})

describe('dead tokens and classes', () => {
  const colors = Object.keys(
    (tailwindConfig as { theme: { extend: { colors: Record<string, string> } } }).theme.extend
      .colors,
  )
  const PREFIX =
    '(?:bg|text|border|ring|outline|fill|stroke|from|to|via|divide|shadow|decoration|accent|caret)'

  it.each(colors)('colour token %s is used', (name) => {
    expect(token(name)).toMatch(/^#/)
    const pattern = new RegExp(
      `(?<![\\w-])(?:[\\w-]+:)*${PREFIX}-${name.replace(/[-]/g, '\\-')}(?:/\\d+)?(?![\\w-])`,
    )

    expect(allText).toMatch(pattern)
  })

  it('keeps no unused classes or config', () => {
    expect(allText).not.toContain('.card-locked')
    expect(allText).not.toContain('.page-grid-3')
    expect(configText).not.toContain('darkMode')
    expect(configText).not.toContain('gutter-lg')
    expect(configText).not.toMatch(/\bnav:/)
  })
})
