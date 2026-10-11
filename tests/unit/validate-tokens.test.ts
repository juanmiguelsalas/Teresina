import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  DEFAULT_PALETTE_HEXES,
  DEFAULT_RAW_VARS,
  PALETTE_LINKED_CONFIG_KEYS,
  checkConfigParity,
  scanStylesheet,
  scrub,
} from '../../tools/style/lib.js'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..', '..')
const read = (...parts: string[]): string => readFileSync(join(ROOT, ...parts), 'utf8')

const scan = (css: string): string[] => scanStylesheet('test.css', css)

describe('the token tier', () => {
  it('allows every kind of raw colour inside :root', () => {
    const css = `
:root {
  --ochre: #C8902E;
  --ink-soft: color-mix(in srgb, var(--filler-grey) 68%, var(--pitch-black));
  --wash: rgba(255, 255, 255, 0.07);
}
`
    expect(scan(css)).toEqual([])
  })

  it('allows preference overrides to re-point variables wholesale', () => {
    const css = `
[data-dyslexia] {
  --font-hand: var(--font-body);
}

[data-density='compact'] {
  --pad-panel: 0.85rem 1rem 1rem;
}
`
    expect(scan(css)).toEqual([])
  })

  it('treats @media as a transparent container for the token tier', () => {
    const css = `
@media (prefers-reduced-motion: reduce) {
  [data-density='compact'] {
    --surface: color-mix(in srgb, var(--sail-blue) 14%, var(--pitch-black));
  }
}
`
    expect(scan(css)).toEqual([])
  })

  it('does not let a shared selector list bleed the tier into other elements', () => {
    // ":root, body" would apply the variables to body too; the tier is a
    // single block, so a hex hiding in the shared rule must be caught.
    const css = `
:root,
body {
  --bg: #040813;
}
`
    const errors = scan(css)
    expect(errors).toHaveLength(1)
    expect(errors[0]).toMatch(/hard-coded hex "#040813"/)
  })
})

describe('component territory', () => {
  it('rejects a hard-coded hex', () => {
    const css = `
:root {
  --accent: #f59e0b;
}

.btn {
  background: linear-gradient(180deg, #f59e0b 0%, #d97706 100%);
}
`
    const errors = scan(css)
    expect(errors).toHaveLength(1)
    expect(errors[0]).toMatch(/^test.css:7 hard-coded hex "#f59e0b"/)
  })

  it('rejects color-mix outside the tier', () => {
    const css = `
.panel:hover {
  background: color-mix(in srgb, var(--paper) 80%, white);
}
`
    const errors = scan(css)
    expect(errors).toHaveLength(1)
    expect(errors[0]).toMatch('color-mix() outside the token tier')
  })

  it('rejects raw palette variables in component rules', () => {
    const css = `
.card {
  border-color: var(--brick-red);
}
`
    const errors = scan(css)
    expect(errors).toHaveLength(1)
    expect(errors[0]).toMatch('raw palette variable --brick-red')
  })

  it('still names the semantic tier freely', () => {
    const css = `
.card {
  color: var(--ink);
  border: 1px solid var(--line);
  background: var(--paper);
}
`
    expect(scan(css)).toEqual([])
  })

  it('does not mistake an id selector for a colour', () => {
    const css = `
#canvas {
  width: 100%;
}

#face {
  background: var(--paper);
}
`
    expect(scan(css)).toEqual([])
  })
})

describe('what a grep would misjudge', () => {
  it('ignores hexes quoted in comments and strings', () => {
    const css = `
/* The header comment itself names color-mix() in prose. */
.banner::after {
  content: "use #f59e0b sparingly";
  background: var(--paper);
}
`
    expect(scan(css)).toEqual([])
  })

  it('reports unbalanced braces instead of silently misjudging blocks', () => {
    const errors = scan('.btn { color: var(--ink);')
    expect(errors).toHaveLength(1)
    expect(errors[0]).toMatch('unbalanced braces')
  })

  it('judges a one-line rule by the block it opens', () => {
    const ok = scan(':root { --accent: #f59e0b; }')
    const bad = scan('.btn { color: #f59e0b; }')
    expect(ok).toEqual([])
    expect(bad).toHaveLength(1)
  })
})

describe('the raw tier against palette.json', () => {
  it('holds every raw-var hex to the §10.2 palette', () => {
    const errors = scanStylesheet('test.css', ':root { --ochre: #123456; }', {
      paletteHexes: DEFAULT_PALETTE_HEXES,
    })
    expect(errors).toHaveLength(1)
    expect(errors[0]).toMatch(/raw tier uses #123456 .*not a §10\.2 palette colour/)
  })

  it('derives the raw variable list from the palette, not a copy of it', () => {
    // brick_red is in palette.json, so --brick-red must be a known raw var...
    expect(DEFAULT_RAW_VARS).toContain('--brick-red')
    // ...and something the palette never named must not be.
    const invented = scanStylesheet('test.css', '.card { border-color: var(--chartreuse); }', {
      rawVarNames: DEFAULT_RAW_VARS,
    })
    expect(invented).toEqual([])
  })

  it('accepts a custom raw-var list so the rule is testable in isolation', () => {
    const errors = scanStylesheet('test.css', '.card { color: var(--mist); }', {
      rawVarNames: ['--mist'],
      paletteHexes: new Set(),
    })
    expect(errors).toHaveLength(1)
    expect(errors[0]).toMatch('raw palette variable --mist')
  })
})

describe("the config's palette-named tokens against palette.json", () => {
  it('accepts the config as it stands on disk', async () => {
    // Root-relative import like CI would do; tsx handles the ESM default.
    const cfg = await import(join(ROOT, 'tailwind.config.js'))
    expect(
      checkConfigParity(cfg.default.theme.extend.colors, { paletteHexes: DEFAULT_PALETTE_HEXES }),
    ).toEqual([])
  })

  it('catches a linked key drifting from the palette', () => {
    // ochre moved in palette.json; the config still pins the old hex.
    const errors = checkConfigParity({ ochre: '#c8902e' }, { paletteHexes: new Set(['#C8901F']) })
    expect(errors).toHaveLength(1)
    expect(errors[0]).toMatch(/'ochre' is #c8902e, but §10\.2 palette\.json says ochre is #C8902E/)
  })

  it('accepts an exact palette hex regardless of case', () => {
    expect(
      checkConfigParity({ ochre: '#C8902E' }, { paletteHexes: DEFAULT_PALETTE_HEXES }),
    ).toEqual([])
  })

  it('lets a palette colour the UI never needed be absent', () => {
    // synthetic_red is §10.2 but art-only: no token, no error.
    expect(
      checkConfigParity({ ochre: '#c8902e' }, { paletteHexes: DEFAULT_PALETTE_HEXES }),
    ).toEqual([])
  })

  it('rejects a linked key that is not a plain hex (a tint slipped in)', () => {
    const errors = checkConfigParity(
      { ochre: 'rgb(200 144 46)' },
      { paletteHexes: DEFAULT_PALETTE_HEXES },
    )
    expect(errors).toHaveLength(1)
    expect(errors[0]).toMatch(/'ochre' must name the §10\.2 palette colour directly/)
  })

  it('does not police semantic tokens that are not palette names', () => {
    // 'primary' is the config's own design, not §10.2's brick_red by another name.
    expect(
      checkConfigParity({ primary: '#7e2411' }, { paletteHexes: DEFAULT_PALETTE_HEXES }),
    ).toEqual([])
  })

  it('links exactly the palette colour names', () => {
    expect(PALETTE_LINKED_CONFIG_KEYS).toContain('ochre')
    expect(PALETTE_LINKED_CONFIG_KEYS).toContain('brick_red')
    expect(PALETTE_LINKED_CONFIG_KEYS).not.toContain('primary')
  })

  it('treats an empty palette as nothing to violate (test isolation)', () => {
    expect(checkConfigParity({ ochre: '#000000' }, { paletteHexes: new Set() })).toEqual([])
  })
})

describe('the files the contract covers', () => {
  it('scans src/styles.css as it stands on disk', () => {
    // Whatever the stylesheet's current state, the tool must be able to read
    // it end to end: a parse crash here is worse than any verdict.
    expect(() => scanStylesheet('styles.css', read('src', 'styles.css'))).not.toThrow()
  })

  it('keeps @font-face files colourless', () => {
    const errors = scanStylesheet('fonts.css', read('src', 'fonts.css'))
    expect(errors).toEqual([])
  })
})

describe('scrubbing', () => {
  it('preserves line structure so errors stay actionable', () => {
    const { selectorLines, valueLines } = scrub('.a {\n  color: red;\n}\n')
    expect(selectorLines).toHaveLength(4)
    expect(valueLines).toHaveLength(4)
    expect(selectorLines[0]).toBe('.a {')
    expect(valueLines[1]).toContain('color: red')
  })

  it('blanks comment contents across lines', () => {
    const { valueLines } = scrub('/* #f59e0b\n   and color-mix() too */\n.b { color: red; }')
    expect(valueLines[0]).not.toContain('f59e0b')
    expect(valueLines[1]).not.toContain('color-mix')
    expect(valueLines[2]).toContain('.b { color: red; }')
  })
})
