/**
 * Token validation — part of `npm run content:check`.
 *
 * The rules live in tools/style/lib.ts, next to the art and rules
 * validators; this wrapper reads the stylesheets the contract covers and
 * reports. Run it on its own with `npm run tokens:check`.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { checkConfigParity, DEFAULT_PALETTE_HEXES, scanStylesheet } from './lib.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const rel = (p: string): string => p.slice(ROOT.length + 1)

const files = ['src/styles.css', 'src/fonts.css'].map((p) => join(ROOT, p))

const errors: string[] = []

console.log('token check:')
for (const file of files) {
  const source = readFileSync(file, 'utf8')
  console.log(`  ${rel(file)} — ${source.split('\n').length} lines`)
  errors.push(...scanStylesheet(rel(file), source))
}
try {
  // Palette-named config keys must still be palette colours (§10.2 parity).
  const cfg = await import(join(ROOT, 'tailwind.config.js'))
  const colors = cfg.default.theme.extend.colors
  errors.push(...checkConfigParity(colors, { paletteHexes: DEFAULT_PALETTE_HEXES }))
  console.log('  tailwind.config.js — palette-named tokens held to palette.json (§10.2)')
} catch (e) {
  errors.push(`tailwind.config.js: unreadable (${e instanceof Error ? e.message : String(e)})`)
}

if (errors.length) {
  console.error(`\n${errors.length} error(s):`)
  for (const e of errors) console.error(`  x ${e}`)
  process.exitCode = 1
} else {
  console.log('\nok')
}
