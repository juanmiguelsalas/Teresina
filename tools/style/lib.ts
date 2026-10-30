/**
 * Shared logic for the token validator — `npm run content:check`.
 *
 * The contract at the top of src/styles.css, made scannable: palette.json
 * (§10.2) is the single source of truth, so raw colour may appear only in the
 * token tier. Below it, components consume semantic tokens, and every tint is
 * derived once, in a token block. A hex pasted into a component rule does not
 * throw at runtime — it just drifts from the palette forever, which is the
 * same silent failure content validation exists to stop.
 *
 * What "the token tier" means, precisely: a rule block whose selector is
 * :root, or an override block that re-points variables wholesale — the
 * preference rules ([data-dyslexia], [data-density='compact']) — including ones nested inside @media, which is
 * e.g. a prefers-reduced-motion override. Everything else
 * is component territory.
 *
 * Two things a naive grep gets wrong, and this does not: the stylesheet's own
 * header comment names color-mix() in prose, and a hex inside a string
 * literal is not a colour. Comments and strings are blanked before matching,
 * with line structure preserved so errors stay actionable — "styles.css:641",
 * not a parse tree.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const HERE = dirname(fileURLToPath(import.meta.url))

export interface PaletteColor {
  name: string
  hex: string
  use?: string
  minEra?: string
}
export interface PaletteFile {
  colors: PaletteColor[]
  gameInkWash?: PaletteColor[]
  gameInkWashEraRules?: Record<string, string[]>
}

const palettePath = join(HERE, '..', '..', 'content', 'art', 'palette.json')
const palette = JSON.parse(readFileSync(palettePath, 'utf8')) as PaletteFile

/** The raw tier, as custom-property names: brick_red -> --brick-red. */
export const DEFAULT_RAW_VARS: string[] = palette.colors.map(
  (c) => `--${c.name.replaceAll('_', '-')}`,
)
/** Hexes the raw tier may name: the palette's own. */
export const DEFAULT_PALETTE_HEXES: ReadonlySet<string> = new Set(
  palette.colors.map((c) => c.hex.toUpperCase()),
)

/** Game ink-wash palette hexes from palette.json gameInkWash. */
export const GAME_INK_WASH_HEXES: ReadonlySet<string> = new Set(
  (palette.gameInkWash ?? []).map((c: PaletteColor) => c.hex.toUpperCase()),
)

/** A colour value: 3/6/8-digit hex, optionally with leading `#`. */
const HEX_VALUE = /^#?(?:[0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/

/**
 * Config keys that carry a raw palette colour by name. DNA of the contract:
 * `ochre` in tailwind.config.js IS the §10.2 colour `ochre` — same name, same
 * exact value, not "a tint inspired by". Keys outside this map (the semantic
 * surface/primary/... tokens) are the config's own design and stay unlinked.
 */
export const PALETTE_LINKED_CONFIG_KEYS: readonly string[] = palette.colors.map((c) => c.name)

export interface ConfigColors {
  /** Config key → raw colour value as written (e.g. `ochre: "#c8902e"`). */
  [key: string]: string
}

/**
 * Verifies that the tailwind config's palette-named tokens still follow
 * palette.json. Only exact palette colours count as "following": if palette
 * `ochre` drifts and the config keeps the old hex, that is an error — the
 * config may not outlive the source of truth it borrowed the name from.
 *
 * - a linked key missing from the config is *not* an error (a palette colour
 *   the UI never needed has no token; §10.2's synthetic_* are art-only);
 * - a linked key whose value is not the palette hex (or is not a plain hex at
 *   all) is an error, so a rename or a tint cannot slip in silently.
 */
export function checkConfigParity(configColors: ConfigColors, opts: ScanOptions = {}): string[] {
  const paletteHexes = opts.paletteHexes ?? DEFAULT_PALETTE_HEXES
  if (paletteHexes.size === 0) {
    // No palette to compare against (e.g. a synthetic test): nothing to violate.
    return []
  }

  const errors: string[] = []
  for (const key of PALETTE_LINKED_CONFIG_KEYS) {
    const value = configColors[key]
    if (value === undefined) {
      // Absent token: the config legitimately consumes only some colours.
      continue
    }
    if (!HEX_VALUE.test(value.trim())) {
      errors.push(
        `tailwind.config.js: '${key}' must name the §10.2 palette colour directly — found "${value}", which is not a plain hex`,
      )
      continue
    }
    if (!paletteHexes.has(value.toUpperCase())) {
      const expected = palette.colors.find((c) => c.name === key)?.hex ?? '#??'
      errors.push(
        `tailwind.config.js: '${key}' is ${value}, but §10.2 palette.json says ${key} is ${expected} — palette.json is the source of truth; update the config (or rename the token if it is no longer palette ${key})`,
      )
    }
  }
  return errors
}

export interface ScanOptions {
  rawVarNames?: string[]
  paletteHexes?: ReadonlySet<string>
}

/**
 * Selectors that may contain raw colour. :root is the token tier itself; the
 * data-attribute rules are overrides that re-point variables and so belong to
 * the same tier — including [data-era='…'], whose blocks define only
 * --era-* background variables from §10.2 palette values. A selector list
 * (`:root, body`) is deliberately NOT token territory: the tier is a single
 * block, not a share.
 */
const TOKEN_SELECTORS =
  /^(?::root|\[data-dyslexia\]|\[data-density(?:\s*=\s*['"]?[a-z-]+['"]?)?\]|\[data-era(?:\s*=\s*['"]?[a-z0-9-]+['"]?)?\])$/i

/**
 * A block is token territory when every non-at-rule selector on the path to
 * it is a token selector. @media is a transparent container, so
 * `@media (prefers-reduced-motion: reduce) { [data-density='compact'] }`
 * counts, while @keyframes step blocks and anything under a component
 * selector do not.
 */
function isTokenTerritory(stack: string[]): boolean {
  const selectors = stack.filter((s) => !s.trimStart().startsWith('@'))
  return selectors.length > 0 && selectors.every((s) => TOKEN_SELECTORS.test(s.trim()))
}

/**
 * Blank comments and string contents while preserving line structure, so
 * matches keep their line numbers. Returns each line twice: once with strings
 * intact (selectors keep `[data-density='compact']`), once with string contents
 * blanked too (values cannot hide a hex in a quoted word).
 */
export function scrub(source: string): { selectorLines: string[]; valueLines: string[] } {
  const selectorLines: string[] = []
  const valueLines: string[] = []
  let inComment = false

  for (const src of source.split('\n')) {
    let sel = ''
    let val = ''
    let i = 0
    while (i < src.length) {
      const ch = src[i]!
      const next = src[i + 1]
      if (inComment) {
        if (ch === '*' && next === '/') {
          inComment = false
          sel += '  '
          val += '  '
          i += 2
          continue
        }
        sel += ch === '\n' ? '\n' : ' '
        val += ch === '\n' ? '\n' : ' '
        i++
        continue
      }
      if (ch === '/' && next === '*') {
        inComment = true
        sel += '  '
        val += '  '
        i += 2
        continue
      }
      if (ch === '"' || ch === "'") {
        // Keep the quotes for selector context, blank the contents for values.
        const quote = ch
        sel += quote
        val += ' '
        i++
        while (i < src.length && src[i] !== quote) {
          sel += src[i] === '\\' ? ' ' : src[i]!
          val += ' '
          i++
        }
        if (i < src.length) {
          sel += quote
          val += ' '
          i++
        }
        continue
      }
      sel += ch
      val += ch
      i++
    }
    selectorLines.push(sel)
    valueLines.push(val)
  }
  return { selectorLines, valueLines }
}

/**
 * 3/4/6/8-digit hex colours. The trailing lookouts keep `#face {` (an id
 * selector) out while keeping `#face;` (a colour) in.
 */
const HEX_SOURCE =
  '#(?:[0-9A-Fa-f]{8}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{4}|[0-9A-Fa-f]{3})(?![\\w-])(?!\\s*\\{)'

/**
 * Scan one stylesheet and return one error string per violation, prefixed
 * with `label:line` so the output is actionable without a parse tree.
 */
export function scanStylesheet(label: string, source: string, opts: ScanOptions = {}): string[] {
  const rawVarNames = opts.rawVarNames ?? DEFAULT_RAW_VARS
  const paletteHexes = opts.paletteHexes ?? DEFAULT_PALETTE_HEXES
  const rawVarUse = new RegExp(`var\\(\\s*(${rawVarNames.join('|')})(?![\\w-])`)
  // Not line-anchored: a one-line `:root { --ochre: #123456; }` must be held
  // to the palette exactly like a multi-line declaration. The lookbehind
  // keeps `--my-ochre:` from matching as `--ochre:`.
  const rawVarDecl = new RegExp(`(?<![\\w-])(${rawVarNames.join('|')})\\s*:`)
  const hexRe = new RegExp(HEX_SOURCE, 'g')

  const errors: string[] = []
  const { selectorLines, valueLines } = scrub(source)
  const stack: string[] = []
  let depth = 0
  /** Hexes defining raw vars, for the palette-parity check. */
  const rawTierHexes = new Map<string, number>()

  const fail = (lineNo: number, message: string): void =>
    void errors.push(`${label}:${lineNo} ${message}`)

  for (let i = 0; i < valueLines.length; i++) {
    const lineNo = i + 1
    const sel = selectorLines[i]!
    const val = valueLines[i]!

    // A line that opens a block is judged as part of the block it opens, so a
    // one-line `:root { --bg: #fff }` counts as the token tier and a one-line
    // `.btn { color: #fff }` does not, each on its own merits.
    const openIdx = sel.indexOf('{')
    const opens = openIdx >= 0 ? sel.slice(0, openIdx).trim() : null
    const stackForLine = opens !== null && !opens.startsWith('@') ? [...stack, opens] : stack
    const token = isTokenTerritory(stackForLine)

    if (!token) {
      const hex = new RegExp(HEX_SOURCE).exec(val)
      if (hex) {
        fail(
          lineNo,
          `hard-coded hex "${hex[0]}" outside the token tier — use a semantic token, or derive the colour in the token block`,
        )
      }
      if (/color-mix\(/.test(val)) {
        fail(
          lineNo,
          'color-mix() outside the token tier — derive the tint once, in the token block',
        )
      }
      const raw = rawVarUse.exec(val)
      if (raw) {
        fail(lineNo, `raw palette variable ${raw[1]} — consume a semantic token instead`)
      }
    }

    // Parity: whatever hexes define the raw tier must be palette colours.
    if (rawVarDecl.test(val)) {
      for (const m of val.matchAll(hexRe)) {
        const hex = m[0].toUpperCase()
        rawTierHexes.set(hex, (rawTierHexes.get(hex) ?? 0) + 1)
      }
    }

    let net = 0
    for (const ch of val) {
      if (ch === '{') {
        depth++
        net++
      } else if (ch === '}') {
        depth--
        net--
      }
    }
    // Prettier-formatted CSS never opens and closes blocks on the same line
    // as another block boundary, so a net of zero leaves the stack alone.
    if (net > 0) {
      // The selector is the text before the first brace — `:root {` pushes
      // ":root", not ":root {", which would never match the token selectors.
      const text = opens ?? (sel.trim() || val.trim())
      for (let k = 0; k < net; k++) stack.push(text)
    } else if (net < 0) {
      for (let k = 0; k < -net; k++) stack.pop()
    }
  }

  if (depth !== 0) {
    errors.push(
      `${label}: unbalanced braces (depth ${depth} at end of file) — block boundaries may be misjudged`,
    )
  }

  for (const [hex, count] of rawTierHexes) {
    if (!paletteHexes.has(hex)) {
      errors.push(
        `${label}: the raw tier uses ${hex} ${count}× but it is not a §10.2 palette colour — palette.json is the source of truth`,
      )
    }
  }

  return errors
}

/**
 * Scan a TypeScript/TSX file for raw hex colours.
 * Game files must use colours from the gameInkWash palette in palette.json.
 * Returns errors for any hex not in the gameInkWash palette.
 */
export function scanGameFile(label: string, source: string): string[] {
  const errors: string[] = []
  const lines = source.split('\n')
  const paletteHexes = GAME_INK_WASH_HEXES

  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1
    const line = lines[i]!
    // Skip comments
    if (line.trim().startsWith('//') || line.trim().startsWith('/*')) continue

    for (const match of line.matchAll(/0x[0-9A-Fa-f]{6}/g)) {
      const hex = match[0].toUpperCase()
      // Allow palette.ts itself (it's the source of truth)
      if (label.endsWith('palette.ts')) continue
      // Normalize 0xRRGGBB to #RRGGBB for comparison with palette.json
      const normalizedHex = '#' + hex.slice(2)
      if (!paletteHexes.has(normalizedHex)) {
        errors.push(
          `${label}:${lineNo} raw hex "${hex}" not in gameInkWash palette — add to content/art/palette.json or use a named constant from palette.ts`,
        )
      }
    }
  }
  return errors
}
