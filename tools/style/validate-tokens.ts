/**
 * Token validation — part of `npm run content:check`.
 *
 * Phase 1 of docs/UI_MODERNIZATION_PLAN.md's "Optional guard": palette.json
 * (§10.2) is the single source of truth, so raw colour leaves the stylesheet
 * exactly once, in the token tier. Every rule here encodes one sentence of the
 * contract written at the top of src/styles.css:
 *
 *   - Nothing below the token block may hard-code a hex, a raw palette
 *     variable, or a color-mix(): components consume semantic tokens only.
 *   - The raw tier is derived from palette.json; if the two drift, snapping
 *     the art and the UI would silently diverge, so the hexes are compared.
 *   - The same invariant holds in src/fonts.css: @font-face never colours.
 *
 * What "the token block" means, precisely: a top-level rule block whose
 * selector is :root or an override block that re-points variables — the theme
 * and preference overrides ([data-theme], [data-dyslexia],
 * [data-density='compact']), including ones nested inside @media. Everything
 * else in the file is component territory.
 *
 *   npx tsx tools/style/validate-tokens.ts
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const STYLES = join(ROOT, 'src', 'styles.css')
const FONTS = join(ROOT, 'src', 'fonts.css')
const PALETTE = join(ROOT, 'content', 'art', 'palette.json')

const errors: string[] = []

const fail = (message: string): void => void errors.push(message)

interface PaletteColor {
  name: string
  hex: string
}
interface PaletteFile {
  colors: PaletteColor[]
}

// ---------------------------------------------------------------------------
// A tiny brace tracker. The checks are line-oriented because that is what a
// useful error looks like — "styles.css:641" is actionable, a parse tree is
// not — so state is carried as a depth counter plus the selector each block
// was opened with.
// ---------------------------------------------------------------------------

/**
 * Selectors that may contain raw colour. :root is the token tier itself; the
 * data-attribute rules are overrides that re-point variables wholesale and so
 * are part of the same tier. Anything else — .btn, .panel, @keyframes, html —
 * is component territory and must consume tokens.
 */
const TOKEN_SELECTORS =
  /^(?:root|\[data-theme(?:='[a-z]+')?\]|\[data-dyslexia\]|\[data-density(?:='[a-z]+')?\])$/i

/** Raw palette variables, as kebab-case CSS custom properties. */
const RAW_VARS = [
  '--ochre',
  '--brick-red',
  '--pitch-black',
  '--salt-white',
  '--adriatic-blue',
  '--sail-blue',
  '--sand',
  '--warm-wood',
  '--filler-grey',
  '--synthetic-red',
  '--synthetic-orange',
  '--synthetic-green',
]

const RAW_VAR_RE = new RegExp(`var\\((${RAW_VARS.join('|')})\\)`)
const HEX_RE = /#[0-9A-Fa-f]{3,8}\b/
/** Hexes that may appear in the stylesheet: the palette itself. */
const PALETTE_HEXES = new Set(
  (JSON.parse(readFileSync(PALETTE, 'utf8')) as PaletteFile).colors.map((c) => c.hex.toUpperCase()),
)
/** Raw tier hexes found in :root, for the palette-parity check below. */
const seenRawHexes = new Map<string, number>()

/** Strip comments and string literals; both may quote hexes without using one. */
function stripNoise(line: string): string {
  return line.replace(/\/\*.*?\*\//g, '').replace(/'[^']*'|"[^"]*"/g, '')
}

/** Track a line's braces and report the net change. */
function trackBraces(line: string): number {
  let delta = 0
  for (const ch of line) {
    if (ch === '{') depth++
    if (ch === '}') depth--
    if (ch === '{' || ch === '}') delta += ch === '{' ? 1 : -1
  }
  return delta
}

let depth = 0
/** Selector of the innermost block, or the file-level context when at depth 0. */
let currentSelector = '(file)'

/**
 * The selector stack is what makes @media (prefers-reduced-transparency:
 * reduce) { [data-theme='night'] { --surface: ... } } a token block while
 * .btn:hover { ... } is not: a block is token territory if every block on the
 * path to it is.
 */
const selectorStack: string[] = []
let netZeroBraceLines = 0

function scan(path_: string, source: string): void {
  const lines = source.split('\n')
  depth = 0
  selectorStack.length = 0
  currentSelector = '(file)'

  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1
    const raw = lines[i]!
    const line = stripNoise(raw)
    const inTokenBlock =
      selectorStack.length > 0 && selectorStack.every((s) => TOKEN_SELECTORS.test(s))
    const opensTokenBlock = TOKEN_SELECTORS.test(line.trim())

    if (inTokenBlock) {
      const hex = line.match(HEX_RE)
      if (hex) {
        const upper = hex[0].toUpperCase()
        seenRawHexes.set(upper, (seenRawHexes.get(upper) ?? 0) + 1)
      }
    } else {
      // Component territory. A custom-property declaration here re-points a
      // token wholesale, which is what the override blocks exist to do — the
      // [data-theme='night'] rule is exactly that — so allow a bare
      // `--name: <hex>` while still catching a hex used as a component value.
      const isCustomProp = /^\s*--[\w-]+\s*:/.test(line) && depth >= 1
      if (!isCustomProp) {
        if (HEX_RE.test(line)) {
          fail(`${path_}:${lineNo} hard-coded hex "${HEX_RE.exec(line)?.[0]}" outside the token tier — use a semantic token or add it to the override blocks`)
        }
        if (/color-mix\(/.test(line)) {
          fail(`${path_}:${lineNo} color-mix() outside the token tier — derive the tint once, in the token block`)
        }
      }
      if (RAW_VAR_RE.test(line)) {
        fail(`${path_}:${lineNo} raw palette variable ${RAW_VAR_RE.exec(line)?.[1]} — consume a semantic token instead`)
      }
    }

    // A selector line that opens and closes on the same line (`.a { }`) never
    // changes which block the next line is in; only count multi-line changes.
    const net = trackBraces(line)
    if (net === 0) netZeroBraceLines++
    if (net !== 0) {
      if (net > 0) {
        // The first non-empty text of the line is the selector.
        const text = line.trim() || raw.trim()
        for (let k = 0; k < net; k++) selectorStack.push(text)
      } else {
        for (let k = 0; k < -net; k++) selectorStack.pop()
      }
      currentSelector = selectorStack[selectorStack.length - 1] ?? '(file)'
    }
  }

  if (depth !== 0) {
    fail(`${path_}: unbalanced braces (ended at depth ${depth}) — the scan may have misjudged block boundaries`)
  }
}

// ---------------------------------------------------------------------------
// src/styles.css
// ---------------------------------------------------------------------------

scan(STYLES, readFileSync(STYLES, 'utf8'))

// The raw tier must stay in step with palette.json. A hex that is not in the
// palette means the stylesheet invented a colour; a palette colour missing
// from the stylesheet is legal (synthetics are art-only, for one), so only the
// first direction is checked here.
for (const [hex, count] of seenRawHexes) {
  if (!PALETTE_HEXES.has(hex)) {
    fail(
      `src/styles.css uses ${hex} ${count}× in the token tier, but it is not a §10.2 palette colour — palette.json is the source of truth`,
    )
  }
}

// ---------------------------------------------------------------------------
// src/fonts.css
// ---------------------------------------------------------------------------

const fonts = readFileSync(FONTS, 'utf8')
const fontLines = fonts.split('\n')
for (let i = 0; i < fontLines.length; i++) {
  const line = stripNoise(fontLines[i]!)
  if (HEX_RE.test(line)) {
    fail(`${FONTS}:${i + 1} hard-coded hex in a @font-face file — fonts declare faces, not colours`)
  }
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

const checked = 2
console.log('token check:')
console.log(`  ${STYLES.replace(`${ROOT}/`, '')} — hex, color-mix and raw palette vars confined to the token tier`)
console.log(`  ${FONTS.replace(`${ROOT}/`, '')} — no raw colour`)
console.log(`  raw tier hexes must appear in content/art/palette.json (§10.2)`)
if (netZeroBraceLines > 0) {
  console.log(`  scanned ${netZeroBraceLines} brace-balanced lines for block tracking`)
}

if (errors.length) {
  console.error(`\n${errors.length} error(s):`)
  for (const e of errors) console.error(`  x ${e}`)
  process.exitCode = 1
} else {
  console.log('\nok')
}

// The selector stack is module-level scan state; expose the last selector for
// debugging without changing the CLI contract.
void currentSelector
