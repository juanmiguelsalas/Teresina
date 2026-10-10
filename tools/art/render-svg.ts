/**
 * Procedural SVG for the class C assets.
 *
 * Two families live here:
 *   - the 24 knowledge card icons of §9.3
 *   - the two lug sails of §5.9.1, drawn from vector primitives exactly as
 *     §10.4 specifies ("Sails are drawn into a RenderTexture from vector
 *     primitives ... and mapped onto a MeshPlane with wind-driven vertex
 *     offsets").
 *
 * Neither family is ever sent to an image model. Image models cannot hold 24
 * icons in a consistent set, and a sail has to be re-drawn from game state
 * every time the player touches the editor.
 */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { OUT_DIR, PATHS, ensureDir, readJson, type ManifestFile, type PaletteFile } from './lib.js'

// ---------------------------------------------------------------------------
// Knowledge icons
// ---------------------------------------------------------------------------

const ICON_SIZE = 128

/**
 * Each icon is a small hand-written mark. They share a stroke weight and a
 * two-colour limit so the set reads as one deck.
 */
const ICONS: Record<string, (ink: string, accent: string) => string> = {
  // Family-story cards: warmer, with a filled centre.
  chioggia_blood: (i, a) => `
    <circle cx="64" cy="64" r="34" fill="none" stroke="${a}" stroke-width="7"/>
    <circle cx="64" cy="64" r="14" fill="${a}"/>
    <path d="M64 18 L64 30 M64 98 L64 110 M18 64 L30 64 M98 64 L110 64"
      stroke="${i}" stroke-width="6" stroke-linecap="round"/>`,

  dove_and_angel: (i, a) => `
    <path d="M22 74 C40 52 62 48 84 56 C94 60 104 58 110 52
             C106 68 92 78 76 80 C60 82 48 92 44 106"
      fill="none" stroke="${a}" stroke-width="7" stroke-linecap="round"/>
    <circle cx="88" cy="48" r="7" fill="${a}"/>`,

  // Passive skills: outlined marks.
  read_the_bora: (i, a) => `
    <path d="M20 84 L44 56 L64 76 L84 44 L108 84"
      fill="none" stroke="${a}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M14 100 L114 100" stroke="${i}" stroke-width="5" stroke-linecap="round"/>`,

  storm_sense: (i, a) => `
    <path d="M74 14 L44 68 L64 68 L52 114 L88 56 L66 56 L80 14 Z"
      fill="${a}" stroke="none"/>
    <path d="M18 40 L30 40 M98 40 L112 40" stroke="${i}" stroke-width="5" stroke-linecap="round"/>`,

  net_mender: (i, a) => `
    <path d="M26 26 L102 26 M26 52 L102 52 M26 78 L102 78
             M26 26 L26 78 M52 26 L52 78 M78 26 L78 78 M102 26 L102 78"
      fill="none" stroke="${a}" stroke-width="5"/>
    <path d="M56 96 L72 96" stroke="${i}" stroke-width="6" stroke-linecap="round"/>`,

  maestros_hands: (i, a) => `
    <path d="M40 96 L40 44 L64 28 L88 44 L88 96 Z"
      fill="none" stroke="${a}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M64 46 L64 84" stroke="${i}" stroke-width="5" stroke-linecap="round"/>`,

  market_eye: (i, a) => `
    <path d="M16 64 C34 38 94 38 112 64 C94 90 34 90 16 64 Z"
      fill="none" stroke="${a}" stroke-width="7" stroke-linejoin="round"/>
    <circle cx="64" cy="64" r="13" fill="${a}"/>`,

  bepis_bank: (i, a) => `
    <path d="M20 56 L64 26 L108 56" fill="none" stroke="${a}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M30 64 L30 98 M52 64 L52 98 M76 64 L76 98 M98 64 L98 98"
      stroke="${i}" stroke-width="6" stroke-linecap="round"/>
    <path d="M20 104 L108 104" stroke="${a}" stroke-width="7" stroke-linecap="round"/>`,

  sponteri_trick: (i, a) => `
    <path d="M64 18 L64 108" stroke="${a}" stroke-width="7" stroke-linecap="round"/>
    <path d="M26 46 C44 40 84 40 102 46" fill="none" stroke="${i}" stroke-width="6" stroke-linecap="round"/>`,

  canal_lore: (i, a) => `
    <path d="M14 82 L64 46 L114 82" fill="none" stroke="${a}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M28 90 C40 104 56 104 68 90 C80 76 96 76 108 90"
      fill="none" stroke="${i}" stroke-width="6" stroke-linecap="round"/>`,

  lighten_smart: (i, a) => `
    <path d="M64 16 L98 40 L98 78 L64 112 L30 78 L30 40 Z"
      fill="none" stroke="${a}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M44 64 L58 78 L88 48" fill="none" stroke="${i}" stroke-width="7" stroke-linecap="round"/>`,

  sole_whisperer: (i, a) => `
    <ellipse cx="58" cy="64" rx="34" ry="22" fill="none" stroke="${a}" stroke-width="7"/>
    <circle cx="80" cy="64" r="5" fill="${a}"/>
    <path d="M24 64 L34 64" stroke="${i}" stroke-width="6" stroke-linecap="round"/>`,

  fleet_reader: (i, a) => `
    <path d="M16 88 C40 72 88 56 112 44" fill="none" stroke="${a}" stroke-width="7" stroke-linecap="round"/>
    <path d="M34 108 L40 88 L60 92 Z" fill="${a}"/>
    <circle cx="88" cy="40" r="6" fill="${i}"/>`,

  night_market: (i, a) => `
    <path d="M18 44 L110 44" stroke="${a}" stroke-width="7" stroke-linecap="round"/>
    <path d="M28 44 L28 100 M52 44 L52 100 M76 44 L76 100 M100 44 L100 100"
      stroke="${i}" stroke-width="6" stroke-linecap="round"/>
    <path d="M14 106 L114 106" stroke="${a}" stroke-width="7" stroke-linecap="round"/>`,

  tonino_friend: (i, a) => `
    <circle cx="46" cy="52" r="16" fill="none" stroke="${a}" stroke-width="7"/>
    <circle cx="88" cy="52" r="16" fill="none" stroke="${a}" stroke-width="7"/>
    <path d="M62 52 L72 52" stroke="${i}" stroke-width="6" stroke-linecap="round"/>`,

  // Era II onward: a slightly cooler accent.
  engine_ear: (i, a) => `
    <path d="M18 64 L18 52 A16 16 0 0 1 50 52 L50 76 A16 16 0 0 0 82 76 L82 52
             A16 16 0 0 1 110 52 L110 64 L110 92 A14 14 0 0 1 96 106 L52 106
             A34 34 0 0 1 18 72 Z"
      fill="none" stroke="${a}" stroke-width="7" stroke-linejoin="round"/>
    <circle cx="94" cy="44" r="5" fill="${i}"/>`,

  hotel_friend: (i, a) => `
    <path d="M24 106 L24 40 L64 20 L104 40 L104 106" fill="none"
      stroke="${a}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M52 106 L52 72 L76 72 L76 106" fill="none" stroke="${i}" stroke-width="6"/>`,

  tourist_tales: (i, a) => `
    <path d="M20 100 C20 66 40 46 64 46 C88 46 108 66 108 100 Z"
      fill="none" stroke="${a}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M52 34 C58 24 70 24 76 34" fill="none" stroke="${i}" stroke-width="6" stroke-linecap="round"/>`,

  careful_accounts: (i, a) => `
    <rect x="24" y="20" width="80" height="88" rx="6" fill="none"
      stroke="${a}" stroke-width="7"/>
    <path d="M40 48 L88 48 M40 68 L88 68 M40 88 L64 88"
      stroke="${i}" stroke-width="6" stroke-linecap="round"/>`,

  radio_voice: (i, a) => `
    <rect x="22" y="54" width="84" height="48" rx="8" fill="none"
      stroke="${a}" stroke-width="7"/>
    <path d="M46 54 L58 26" stroke="${i}" stroke-width="6" stroke-linecap="round"/>
    <circle cx="40" cy="78" r="8" fill="${a}"/>
    <path d="M62 74 L62 82 M78 74 L78 82" stroke="${i}" stroke-width="5" stroke-linecap="round"/>`,

  // Era IV: cooler still, sand accents.
  sieve_honesty: (i, a) => `
    <circle cx="64" cy="64" r="42" fill="none" stroke="${a}" stroke-width="7"/>
    <path d="M64 22 L64 106 M22 64 L106 64 M34 34 L94 94 M94 34 L34 94"
      stroke="${i}" stroke-width="5"/>
    <circle cx="64" cy="64" r="9" fill="${a}"/>`,

  bed_reader: (i, a) => `
    <path d="M14 92 C14 66 34 50 64 50 C94 50 114 66 114 92 Z"
      fill="none" stroke="${a}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M40 92 L40 76 M64 92 L64 68 M88 92 L88 76"
      stroke="${i}" stroke-width="5" stroke-linecap="round"/>`,

  // Burden cards: grey, dashed, deliberately colder than the rest of the deck.
  doubt: (i, a) => `
    <path d="M64 20 L64 46" stroke="${a}" stroke-width="8" stroke-linecap="round"/>
    <circle cx="64" cy="70" r="7" fill="${a}"/>
    <path d="M64 88 L64 92" stroke="${a}" stroke-width="8" stroke-linecap="round"/>
    <circle cx="64" cy="64" r="46" fill="none" stroke="${i}" stroke-width="5"
      stroke-dasharray="10 10"/>`,

  grief: (i, a) => `
    <path d="M64 96 C44 76 28 64 28 48 C28 36 38 28 48 28 C56 28 62 34 64 40
             C66 34 72 28 80 28 C90 28 100 36 100 48 C100 64 84 76 64 96 Z"
      fill="none" stroke="${a}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M44 112 C54 100 74 100 84 112" fill="none" stroke="${i}"
      stroke-width="5" stroke-dasharray="8 8" stroke-linecap="round"/>`,
}

function renderIcon(id: string, palette: PaletteFile): string {
  const draw = ICONS[id]
  if (!draw) throw new Error(`no procedural icon defined for "${id}"`)

  const ink = palette.colors.find((c) => c.name === 'pitch_black')!.hex
  const accent = palette.colors.find((c) => c.name === 'ochre')!.hex
  const isBurden = id === 'doubt' || id === 'grief'
  const accentColor = isBurden ? palette.colors.find((c) => c.name === 'filler_grey')!.hex : accent

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ICON_SIZE} ${ICON_SIZE}" width="${ICON_SIZE}" height="${ICON_SIZE}">
  <g fill="none">${draw(ink, accentColor)}</g>
</svg>
`
}

// ---------------------------------------------------------------------------
// Sails (§5.9.1)
// ---------------------------------------------------------------------------

export type SailPattern =
  'none' | 'bands_2' | 'bands_3' | 'vertical_split' | 'diagonal' | 'quarters' | 'border'

export type SailSymbol =
  | 'cross'
  | 'star'
  | 'pentacle'
  | 'sun_wheel'
  | 'moon'
  | 'heart'
  | 'anchor'
  | 'oculus'
  | 'fish'
  | 'initials'

export interface SailDesign {
  baseColor: string
  pattern: SailPattern
  patternColor: string
  symbol: SailSymbol
  symbolColor: string
  symbolPosition: 'center' | 'upper' | 'lower'
  initials?: string
}

/** A lug sail, as described in §2.2: tall, four-cornered, hung from a yard. */
const SAIL_OUTLINE = 'M 30 40 L 250 8 L 470 46 L 442 470 L 62 470 Z'

function clipPath(id: string): string {
  return `<clipPath id="${id}"><path d="${SAIL_OUTLINE}"/></clipPath>`
}

function patternMarkup(pattern: SailPattern, color: string, uid: string): string {
  switch (pattern) {
    case 'none':
      return ''
    case 'bands_2':
      return `<rect x="0" y="150" width="500" height="80" fill="${color}"/>
        <rect x="0" y="300" width="500" height="80" fill="${color}"/>`
    case 'bands_3':
      return `<rect x="0" y="120" width="500" height="60" fill="${color}"/>
        <rect x="0" y="240" width="500" height="60" fill="${color}"/>
        <rect x="0" y="360" width="500" height="60" fill="${color}"/>`
    case 'vertical_split':
      return `<rect x="230" y="0" width="120" height="500" fill="${color}"/>`
    case 'diagonal':
      return `<path d="M 0 470 L 500 180 L 500 270 L 0 500 Z" fill="${color}"/>`
    case 'quarters': {
      const c = color
      return `<path d="M 30 40 L 250 8 L 250 240 L 30 240 Z" fill="${c}"/>
        <path d="M 442 240 L 442 470 L 250 470 L 250 240 Z" fill="${c}"/>`
    }
    case 'border':
      return `<path d="${SAIL_OUTLINE}" fill="none" stroke="${color}" stroke-width="34"/>`
    default:
      void uid
      return ''
  }
}

function symbolMarkup(symbol: SailSymbol, color: string, cx: number, cy: number): string {
  const s = (n: number) => n.toFixed(1)
  switch (symbol) {
    case 'cross':
      return `<path d="M ${s(cx - 9)} ${s(cy - 44)} L ${s(cx + 9)} ${s(cy + 44)}" stroke="${color}" stroke-width="17" stroke-linecap="round"/>
        <path d="M ${s(cx - 38)} ${s(cy - 12)} L ${s(cx + 38)} ${s(cy + 12)}" stroke="${color}" stroke-width="17" stroke-linecap="round"/>`
    case 'star': {
      const pts: string[] = []
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 46 : 20
        const a = (Math.PI / 5) * i - Math.PI / 2
        pts.push(`${s(cx + Math.cos(a) * r)},${s(cy + Math.sin(a) * r)}`)
      }
      return `<polygon points="${pts.join(' ')}" fill="${color}"/>`
    }
    case 'pentacle': {
      const pts: string[] = []
      for (let i = 0; i < 5; i++) {
        const a = (Math.PI * 2 * 2 * i) / 5 - Math.PI / 2
        pts.push(`${s(cx + Math.cos(a) * 48)},${s(cy + Math.sin(a) * 48)}`)
      }
      return `<polygon points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="9" stroke-linejoin="round"/>`
    }
    case 'sun_wheel': {
      const rays: string[] = []
      for (let i = 0; i < 12; i++) {
        const a = (Math.PI / 6) * i
        const isLong = i % 2 === 0
        const r1 = 18
        const r2 = isLong ? 46 : 38
        rays.push(
          `<line x1="${s(cx + Math.cos(a) * r1)}" y1="${s(cy + Math.sin(a) * r1)}" x2="${s(cx + Math.cos(a) * r2)}" y2="${s(cy + Math.sin(a) * r2)}" stroke="${color}" stroke-width="${isLong ? 8 : 6}" stroke-linecap="round"/>`,
        )
      }
      return `<circle cx="${s(cx)}" cy="${s(cy)}" r="18" fill="none" stroke="${color}" stroke-width="8"/>
        <circle cx="${s(cx)}" cy="${s(cy)}" r="8" fill="${color}"/>${rays.join('')}`
    }
    case 'moon':
      return `<path d="M ${s(cx + 18)} ${s(cy - 46)} A 46 46 0 1 0 ${s(cx + 18)} ${s(cy + 46)} A 34 34 0 1 1 ${s(cx + 18)} ${s(cy - 46)} Z" fill="${color}"/>`
    case 'anchor':
      return `<circle cx="${s(cx)}" cy="${s(cy - 38)}" r="10" fill="none" stroke="${color}" stroke-width="8"/>
        <rect x="${s(cx - 30)}" y="${s(cy - 24)}" width="60" height="9" rx="2" fill="${color}"/>
        <line x1="${s(cx)}" y1="${s(cy - 20)}" x2="${s(cx)}" y2="${s(cy + 34)}" stroke="${color}" stroke-width="9" stroke-linecap="round"/>
        <path d="M ${s(cx - 36)} ${s(cy + 14)} C ${s(cx - 28)} ${s(cy + 42)} ${s(cx + 28)} ${s(cy + 42)} ${s(cx + 36)} ${s(cy + 14)}" fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round"/>
        <polygon points="${s(cx - 40)},${s(cy + 12)} ${s(cx - 26)},${s(cy + 14)} ${s(cx - 34)},${s(cy + 24)}" fill="${color}"/>
        <polygon points="${s(cx + 40)},${s(cy + 12)} ${s(cx + 26)},${s(cy + 14)} ${s(cx + 34)},${s(cy + 24)}" fill="${color}"/>`
    case 'oculus':
      return `<ellipse cx="${s(cx)}" cy="${s(cy)}" rx="44" ry="26" fill="none" stroke="${color}" stroke-width="10"/>
        <circle cx="${s(cx)}" cy="${s(cy)}" r="16" fill="${color}"/>
        <circle cx="${s(cx + 3)}" cy="${s(cy - 3)}" r="4" fill="#FFFFFF"/>`
    case 'fish':
      return `<path d="M ${s(cx - 40)} ${s(cy)} C ${s(cx - 30)} ${s(cy - 22)} ${s(cx + 20)} ${s(cy - 22)} ${s(cx + 36)} ${s(cy)} C ${s(cx + 20)} ${s(cy + 22)} ${s(cx - 30)} ${s(cy + 22)} ${s(cx - 40)} ${s(cy)} Z" fill="none" stroke="${color}" stroke-width="8"/>
        <polygon points="${s(cx + 32)},${s(cy)} ${s(cx + 52)},${s(cy - 20)} ${s(cx + 46)},${s(cy)} ${s(cx + 52)},${s(cy + 20)}" fill="${color}"/>
        <circle cx="${s(cx - 24)}" cy="${s(cy - 4)}" r="4.5" fill="${color}"/>`
    case 'heart':
      return `<path d="M ${s(cx)} ${s(cy + 38)} C ${s(cx - 42)} ${s(cy + 8)} ${s(cx - 42)} ${s(cy - 26)} ${s(cx)} ${s(cy - 12)} C ${s(cx + 42)} ${s(cy - 26)} ${s(cx + 42)} ${s(cy + 8)} ${s(cx)} ${s(cy + 38)} Z" fill="${color}"/>`
    case 'initials':
      return '' // rendered as <text> by the caller, which owns the font
    default:
      return ''
  }
}

/** The sail outline is always pitch black, whatever the sail's own colour. */
const OUTLINE_INK = '#1E1B18'

export function renderSail(design: SailDesign, palette: PaletteFile, id = 'sail'): string {
  const colorOf = (name: string) => palette.colors.find((c) => c.name === name)?.hex ?? '#888888'
  const base = colorOf(design.baseColor)
  const patternColor = colorOf(design.patternColor)
  const symbolColor = colorOf(design.symbolColor)

  const cy = design.symbolPosition === 'upper' ? 150 : design.symbolPosition === 'lower' ? 360 : 255
  const cx = 250

  const body = design.symbol === 'initials' ? '' : symbolMarkup(design.symbol, symbolColor, cx, cy)
  const initials =
    design.symbol === 'initials'
      ? `<text x="${cx}" y="${cy + 22}" font-family="IM Fell English, Georgia, serif" font-size="104"
         text-anchor="middle" fill="${symbolColor}">${(design.initials ?? 'AB').slice(0, 2).toUpperCase()}</text>`
      : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="500" height="500">
  <defs>${clipPath(`${id}-clip`)}</defs>
  <g clip-path="url(#${id}-clip)">
    <rect width="500" height="500" fill="${base}"/>
    ${patternMarkup(design.pattern, patternColor, `${id}-pat`)}
    ${body}
    ${initials}
  </g>
  <path d="${SAIL_OUTLINE}" fill="none" stroke="${OUTLINE_INK}" stroke-width="6" stroke-linejoin="round"/>
</svg>
`
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function main(): void {
  const palette = readJson<PaletteFile>(PATHS.palette)
  const dir = join(OUT_DIR, 'svg')
  ensureDir(dir)

  let written = 0
  for (const id of Object.keys(ICONS).sort()) {
    writeFileSync(join(dir, `knowledge.${id}.svg`), renderIcon(id, palette), 'utf8')
    written++
  }

  // The design the guide suggests in §6.0 step 2, as a reference sheet.
  const defaultSail: SailDesign = {
    baseColor: 'ochre',
    pattern: 'bands_2',
    patternColor: 'brick_red',
    symbol: 'sun_wheel',
    symbolColor: 'salt_white',
    symbolPosition: 'center',
  }
  writeFileSync(join(dir, 'sail.reference.svg'), renderSail(defaultSail, palette, 'ref'), 'utf8')
  writeFileSync(
    join(dir, 'sail.initials.svg'),
    renderSail({ ...defaultSail, symbol: 'initials', initials: 'TB' }, palette, 'init'),
    'utf8',
  )

  console.log(`wrote ${written} knowledge icons + 2 reference sails to ${dir}`)

  // Every class C knowledge icon in the manifest must have a mark, and every
  // mark must be claimed by the manifest. A knowledge card with no icon is a
  // content bug, and an unused mark is drift.
  const manifest = readJson<ManifestFile>(PATHS.manifest)
  const declared = manifest.assets
    .filter((a) => a.template === 'icon')
    .map((a) => a.key.replace(/^knowledge\./, ''))
    .sort()
  const drawn = Object.keys(ICONS).sort()

  const missing = declared.filter((id) => !drawn.includes(id))
  const extra = drawn.filter((id) => !declared.includes(id))
  if (missing.length || extra.length) {
    if (missing.length) console.error(`icons declared but not drawn: ${missing.join(', ')}`)
    if (extra.length) console.error(`icons drawn but not declared: ${extra.join(', ')}`)
    throw new Error('knowledge icon set does not match the manifest')
  }
  console.log(`  ${drawn.length} icons match the manifest`)
}

if (process.argv[1]?.endsWith('render-svg.ts')) {
  try {
    main()
  } catch (err) {
    console.error(err)
    process.exitCode = 1
  }
}
