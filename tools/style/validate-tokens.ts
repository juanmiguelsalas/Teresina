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
import { scanStylesheet } from './lib.js'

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
console.log('  raw tier hexes held to content/art/palette.json (§10.2)')

if (errors.length) {
  console.error(`\n${errors.length} error(s):`)
  for (const e of errors) console.error(`  x ${e}`)
  process.exitCode = 1
} else {
  console.log('\nok')
}
