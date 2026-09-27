/**
 * Text compositing — the reason the art pipeline is allowed to say no to image
 * models.
 *
 * §4.6 of the art bible: an image model never spells. Everything readable in
 * this game is composited here with a real font from §10.6:
 *   - the name board on the bow ("TERESINA")
 *   - species names on the catch cards
 *   - place labels on the sea table chart
 *   - any signage in a location plate
 *
 * Fonts are baked in as **vector outlines, not as a font reference**. librsvg
 * (the renderer inside sharp) silently ignores an `@font-face` with a base64
 * data URI and falls back to whatever fontconfig resolves, which means every
 * line ends up in the same host default serif — six different-looking logbooks
 * that are all the same face. Converting each glyph to a path with opentype.js
 * makes the output exact and, more importantly, identical on every machine:
 * CI runs Linux, and the person running this may be on anything.
 *
 * A missing font is reported, never silently substituted.
 *
 *   npx tsx tools/art/text-composite.ts --list
 *   npx tsx tools/art/text-composite.ts --job boat.name_board --out board.png
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import sharp from 'sharp'
import opentype from 'opentype.js'
import {
  FONT_DIR,
  OUT_DIR,
  PATHS,
  ensureDir,
  readJson,
  type ManifestFile,
  type PaletteFile,
} from './lib.js'

export interface TextJob {
  /** Asset key this text belongs to. */
  key: string
  text: string
  /** Palette name or literal hex. */
  color: string
  /** Which §10.6 font. */
  fontSlot: 'title' | 'body' | 'log_bepi' | 'log_nina' | 'log_ivo' | 'log_marta'
  size: number
  x: number
  y: number
  /** Anchor and optional tracking, both of which matter for a name board. */
  anchor: 'start' | 'middle' | 'end'
  letterSpacing?: number
  /** Optional plate behind the text, e.g. the wooden name board. */
  plate?: { fill: string; x: number; y: number; width: number; height: number; stroke?: string }
  /** Shrink the type until it fits this width. Required when a plate is set. */
  maxWidth?: number
  opacity?: number
}

// ---------------------------------------------------------------------------
// Fonts
// ---------------------------------------------------------------------------

/**
 * File name of each font in assets/fonts. §10.6 requires verifying every
 * licence before release; see the legal checklist in §16.2.
 */
const FONT_FILES: Record<TextJob['fontSlot'], string> = {
  title: 'IMFellEnglish-Regular.ttf',
  body: 'EBGaramond-Regular.ttf',
  log_bepi: 'ReenieBeanie-Regular.ttf',
  log_nina: 'Caveat-Regular.ttf',
  log_ivo: 'PatrickHand-Regular.ttf',
  log_marta: 'Kalam-Regular.ttf',
}

export interface LoadedFont {
  family: string
  font: opentype.Font | null
  path: string
}

const fontCache = new Map<TextJob['fontSlot'], LoadedFont>()

/** Load and parse a font once. A missing file yields `font: null`. */
export function loadFont(slot: TextJob['fontSlot'], palette: PaletteFile): LoadedFont {
  const cached = fontCache.get(slot)
  if (cached) return cached

  const family = palette.fonts[slot] ?? 'Georgia, serif'
  const path = join(FONT_DIR, FONT_FILES[slot])
  let font: opentype.Font | null = null
  if (existsSync(path)) {
    try {
      font = opentype.parse(readFileSync(path).buffer as ArrayBuffer)
    } catch (err) {
      console.error(`  x ${family}: could not parse ${path} — ${(err as Error).message}`)
    }
  }
  const loaded: LoadedFont = { family, font, path }
  fontCache.set(slot, loaded)
  return loaded
}

/**
 * Lay a string out along a baseline and return it as SVG path data.
 *
 * Letter spacing is applied per glyph, which matters for the name board: a
 * carved board lettered by hand has air between the letters.
 */
/**
 * Repair malformed coordinates before they reach the renderer.
 *
 * opentype.js can emit a literal `NaN` for a point inside a glyph outline (the
 * leg of the `R` in IM Fell English, for one). librsvg does not reject the
 * path — it *stops parsing the rest of the `d` attribute*, so every glyph after
 * the bad one silently disappears. A name board that reads "TERE" is far worse
 * than one with a slightly wrong leg, so the NaN is replaced and reported.
 *
 * Returns the repaired data and whether anything had to be fixed.
 */
export function sanitisePath(data: string): { path: string; repaired: boolean } {
  if (!/NaN|Infinity|undefined/.test(data)) return { path: data, repaired: false }
  const path = data
    .replace(/NaN/g, '0')
    .replace(/-?Infinity/g, '0')
    .replace(/undefined/g, '0')
  return { path, repaired: true }
}

export function textToPath(job: TextJob, loaded: LoadedFont): { path: string; width: number } {
  const font = loaded.font
  if (!font) return { path: '', width: 0 }

  const glyphs = font.stringToGlyphs(job.text)
  const unitsPerEm = font.unitsPerEm || 1000
  const tracking = job.letterSpacing ?? 0

  const measure = (size: number) => {
    const scale = size / unitsPerEm
    const advances = glyphs.map((g) => (g.advanceWidth ?? 0) * scale)
    const width =
      advances.reduce((sum, a) => sum + a, 0) + tracking * Math.max(0, glyphs.length - 1)
    return { advances, width }
  }

  // Fit to the plate if one was given. A carved board has a fixed width, and
  // "TERESINA" at a fixed point size simply runs off the end of it. The tracking
  // term does not scale with the point size, so one factor leaves a few pixels
  // of overshoot: iterate, and aim a fraction under the budget so float drift
  // cannot leave it a hundredth of a pixel over.
  let size = job.size
  let { advances, width } = measure(size)
  if (job.maxWidth) {
    const target = job.maxWidth * 0.998
    for (let pass = 0; pass < 4 && width > target; pass++) {
      size = Math.max(4, size * (target / width))
      ;({ advances, width } = measure(size))
    }
  }

  // opentype.js already emits the outline in SVG coordinates (y downward from
  // the baseline), so no vertical flip is wanted here — adding one renders the
  // text upside down.
  let x = job.anchor === 'middle' ? -width / 2 : job.anchor === 'end' ? -width : 0

  const parts: string[] = []
  for (let i = 0; i < glyphs.length; i++) {
    const glyph = glyphs[i]!
    if (glyph.index !== 0 || job.text[i] !== ' ') {
      parts.push(glyph.getPath(x, 0, size).toPathData(2))
    }
    x += advances[i]! + tracking
  }

  const { path, repaired } = sanitisePath(parts.join(' '))
  if (repaired) {
    console.error(
      `  ! ${loaded.family}: malformed outline repaired while setting "${job.text}". ` +
        `The glyph renders approximately. See sanitisePath().`,
    )
  }

  return { path, width }
}

// ---------------------------------------------------------------------------
// SVG
// ---------------------------------------------------------------------------

export function buildSvg(
  jobs: TextJob[],
  width: number,
  height: number,
  palette: PaletteFile,
): string {
  const body = jobs
    .map((job) => {
      const plate = job.plate
        ? `<rect x="${job.plate.x}" y="${job.plate.y}" width="${job.plate.width}" height="${job.plate.height}"
             fill="${job.plate.fill}"${job.plate.stroke ? ` stroke="${job.plate.stroke}" stroke-width="4"` : ''}/>`
        : ''

      const loaded = loadFont(job.fontSlot, palette)
      if (!loaded.font) {
        throw new Error(
          `font "${FONT_FILES[job.fontSlot]}" for slot "${job.fontSlot}" is missing. Run: npm run art:fonts`,
        )
      }

      const { path } = textToPath(job, loaded)
      const opacity = job.opacity !== undefined ? ` opacity="${job.opacity}"` : ''

      return `${plate}
    <g transform="translate(${job.x} ${job.y})" fill="${job.color}"${opacity}>
      <path d="${path}"/>
    </g>`
    })
    .join('\n')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  ${body}
</svg>
`
}

// ---------------------------------------------------------------------------
// Jobs derived from the manifest
// ---------------------------------------------------------------------------

/**
 * §5.4.1 names. These move to content/species.json when Layer 2 (M2) creates
 * it; the art pipeline reads them from wherever they live, and this is only the
 * temporary home so M0 can validate the text path.
 */
const SPECIES_NAMES: Record<string, string> = {
  mixed_fish: 'Mixed small fish',
  anchovy: 'Anchovy',
  sardine: 'Sardine',
  cuttlefish: 'Cuttlefish',
  mantis_shrimp: 'Mantis shrimp',
  red_mullet: 'Red mullet',
  hake: 'Hake',
  musky_octopus: 'Musky octopus',
  squid: 'Squid',
  prawn: 'Caramote prawn',
  sole: 'Common sole',
  turbot: 'Turbot',
  striped_venus: 'Striped venus',
  smooth_clam: 'Smooth clam',
}

/** §2.3: the places the sea table chart labels. */
const CHART_LABELS = ['Cesenatico', 'Bellaria Igea Marina', 'Portocanale', 'Rimini']

export function jobsForKey(key: string, palette: PaletteFile): TextJob[] {
  const ink = palette.colors.find((c) => c.name === 'pitch_black')!.hex
  const salt = palette.colors.find((c) => c.name === 'salt_white')!.hex

  if (key === 'boat.name_board') {
    // The name is the one piece of text on the boat that must survive to the
    // epilogue, where it is read as a memory rather than as a label.
    return [
      {
        key,
        text: 'TERESINA',
        color: salt,
        fontSlot: 'title',
        size: 132,
        x: 512,
        y: 320,
        anchor: 'middle',
        letterSpacing: 10,
        // Leave a margin inside the stroke so the letters never touch it.
        maxWidth: 700,
        plate: { fill: ink, x: 120, y: 200, width: 784, height: 190, stroke: salt },
      },
    ]
  }

  if (key.startsWith('species.')) {
    const id = key.replace(/^species\./, '')
    const name = SPECIES_NAMES[id]
    if (!name) return []
    return [
      {
        key,
        text: name,
        color: ink,
        fontSlot: 'body',
        size: 52,
        x: 256,
        y: 352,
        anchor: 'middle',
      },
    ]
  }

  if (key === 'seatable.chart') {
    return CHART_LABELS.map((label, i) => ({
      key,
      text: label,
      color: ink,
      fontSlot: 'body' as const,
      size: 30,
      x: 180 + (i % 2) * 720,
      y: 300 + i * 140,
      anchor: 'start' as const,
      opacity: 0.85,
    }))
  }

  return []
}

export function allJobs(palette: PaletteFile): TextJob[] {
  const manifest = readJson<ManifestFile>(PATHS.manifest)
  return manifest.assets
    .filter((a) => a.post.includes('text_composite'))
    .flatMap((a) => jobsForKey(a.key, palette))
}

// ---------------------------------------------------------------------------
// Composite
// ---------------------------------------------------------------------------

export async function compositeJobs(
  base: Buffer | null,
  jobs: TextJob[],
  width: number,
  height: number,
  palette: PaletteFile,
): Promise<Buffer> {
  const overlay = Buffer.from(buildSvg(jobs, width, height, palette))
  const baseImage =
    base ??
    (await sharp({
      create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
    })
      .png()
      .toBuffer())

  return sharp(baseImage)
    .composite([{ input: overlay, top: 0, left: 0 }])
    .png()
    .toBuffer()
}

export function missingFonts(palette: PaletteFile): string[] {
  return (Object.keys(FONT_FILES) as TextJob['fontSlot'][])
    .filter((slot) => !existsSync(join(FONT_DIR, FONT_FILES[slot])))
    .map((slot) => `${slot} (${palette.fonts[slot]})`)
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const palette = readJson<PaletteFile>(PATHS.palette)
  const jobs = allJobs(palette)
  const missing = missingFonts(palette)

  if (process.argv.includes('--list')) {
    console.log(`${jobs.length} text job(s) from the manifest:`)
    for (const job of jobs) console.log(`  ${job.key}  "${job.text}"  [${job.fontSlot}]`)
    return
  }

  if (missing.length > 0) {
    console.error(`WARNING: ${missing.length} font file(s) missing from ${FONT_DIR}:`)
    for (const name of missing) console.error(`  - ${name}`)
    console.error('  Text will render with whatever the host has. See §10.6 and the')
    console.error('  licence checklist in §16.2 before shipping.')
    console.error(`  Fetch them into ${FONT_DIR}:`)
    for (const slot of Object.keys(FONT_FILES) as TextJob['fontSlot'][]) {
      console.error(
        `    ${palette.fonts[slot]}: https://fonts.google.com/specimen/${encodeURIComponent(palette.fonts[slot]!.replace(/ /g, '+'))}`,
      )
    }
  }

  const jobIndex = process.argv.indexOf('--job')
  const outIndex = process.argv.indexOf('--out')
  const selected = jobIndex >= 0 ? jobs.filter((j) => j.key === process.argv[jobIndex + 1]) : jobs
  if (selected.length === 0) {
    console.error('no matching text job')
    process.exitCode = 1
    return
  }

  const out = outIndex >= 0 ? process.argv[outIndex + 1]! : join(OUT_DIR, 'text')
  ensureDir(out.endsWith('.png') ? resolve(out, '..') : out)

  for (const key of [...new Set(selected.map((j) => j.key))]) {
    const group = selected.filter((j) => j.key === key)
    const [w, h] = dimensionsFor(key)
    const basePath = join(OUT_DIR, `${key}.png`)
    const base = existsSync(basePath) ? readFileSync(basePath) : null
    if (!base) {
      console.error(`  ${key}: no base plate at ${basePath}; writing a text-only PNG`)
    }
    const buffer = await compositeJobs(base, group, w, h, palette)
    const target = out.endsWith('.png') ? out : join(out, `${key}.png`)
    mkdirSync(resolve(target, '..'), { recursive: true })
    writeFileSync(target, buffer)
    console.log(`  ${key} -> ${basename(target)}`)
  }
}

/** Name board is a wide plate; everything else sits on its own canvas. */
function dimensionsFor(key: string): [number, number] {
  if (key === 'boat.name_board') return [1024, 590]
  if (key === 'seatable.chart') return [2048, 1024]
  if (key.startsWith('species.')) return [512, 384]
  return [1024, 1024]
}

if (process.argv[1]?.endsWith('text-composite.ts')) {
  main().catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
}
