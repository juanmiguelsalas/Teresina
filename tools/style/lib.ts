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
 * :root, or an override block that re-points variables wholesale — the theme
 * and preference rules ([data-theme], [data-dyslexia],
 * [data-density='compact']) — including ones nested inside @media, which is
 * how prefers-reduced-transparency restores the night tokens. Everything else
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
}
export interface PaletteFile {
  colors: PaletteColor[]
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

export interface ScanOptions {
  rawVarNames?: string[]
  paletteHexes?: ReadonlySet<string>
}

/**
 * Selectors that may contain raw colour. :root is the token tier itself; the
 * data-attribute rules are overrides that re-point variables and so belong to
 * the same tier. A selector list (`:root, body`) is deliberately NOT token
 * territory: the tier is a single block, not a share.
 */
const TOKEN_SELECTORS =
  /^(?::root|\[data-theme(?:\s*=\s*['"]?[a-z-]+['"]?)?\]|\[data-dyslexia\]|\[data-density(?:\s*=\s*['"]?[a-z-]+['"]?)?\])$/i

/**
 * A block is token territory when every non-at-rule selector on the path to
 * it is a token selector. @media is a transparent container, so
 * `@media (prefers-reduced-transparency: reduce) { [data-theme='night'] }`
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
 * intact (selectors keep `[data-theme='night']`), once with string contents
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
