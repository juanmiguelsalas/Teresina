/**
 * Palette snap — the post-process that makes style drift impossible.
 *
 * Generated art is snapped toward the closed 12-colour palette of §10.2 with a
 * deterministic brush-texture mask: roughly 70% blended to the nearest palette
 * colour, 30% left as generated, modulated by multi-octave value noise so the
 * result reads as paint rather than a posterised vector.
 *
 * This runs regardless of which model produced the image, so the whole art set
 * is coherent by construction. If commissioned art replaces the placeholders
 * later, this same script becomes the coherence validator.
 *
 *   npx tsx tools/art/palette-snap.ts --in assets/generated/raw --out assets/generated
 *   npx tsx tools/art/palette-snap.ts --in one.png --out out.png --era e1
 */
import { readdirSync, mkdirSync, existsSync, readFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import sharp from 'sharp'
import {
  OUT_DIR,
  PATHS,
  hashString,
  hexToRgb,
  paletteForEra,
  readJson,
  type EraId,
  type PaletteColor,
  type PaletteFile,
} from './lib.js'

// ---------------------------------------------------------------------------
// Deterministic value noise. No Math.random: the same file must always produce
// the same brush texture, or the pipeline is not reproducible.
// ---------------------------------------------------------------------------

function hash2(x: number, y: number, seed: number): number {
  let h = seed ^ (x * 374761393) ^ (y * 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t)
}

function valueNoise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = smooth(x - xi)
  const yf = smooth(y - yi)
  const a = hash2(xi, yi, seed)
  const b = hash2(xi + 1, yi, seed)
  const c = hash2(xi, yi + 1, seed)
  const d = hash2(xi + 1, yi + 1, seed)
  return a * (1 - xf) * (1 - yf) + b * xf * (1 - yf) + c * (1 - xf) * yf + d * xf * yf
}

/** Multi-octave noise in [0,1]. Low frequency gives brush masses, high gives tooth. */
function fbm(x: number, y: number, seed: number): number {
  let sum = 0
  let amplitude = 0.5
  let frequency = 0.06
  let norm = 0
  for (let octave = 0; octave < 4; octave++) {
    sum += amplitude * valueNoise(x * frequency, y * frequency, seed + octave * 101)
    norm += amplitude
    amplitude *= 0.5
    frequency *= 2.3
  }
  return sum / norm
}

// ---------------------------------------------------------------------------
// Nearest palette colour
// ---------------------------------------------------------------------------

/**
 * Weighted euclidean. The weights approximate perceived difference, so a
 * palette colour that "looks right" wins over one that is closer in raw RGB.
 */
function nearestIndex(r: number, g: number, b: number, colors: [number, number, number][]): number {
  let best = 0
  let bestDist = Infinity
  for (let i = 0; i < colors.length; i++) {
    const [pr, pg, pb] = colors[i]!
    const dr = r - pr
    const dg = g - pg
    const db = b - pb
    const dist = 2 * dr * dr + 4 * dg * dg + 3 * db * db
    if (dist < bestDist) {
      bestDist = dist
      best = i
    }
  }
  return best
}

const SNAP_BASE = 0.7
const SNAP_RANGE = 0.3

export interface SnapOptions {
  /** Base strength of the snap, 0-1. */
  strength?: number
  /** Varies the brush texture per asset so two assets do not share a pattern. */
  seed?: number
}

export interface SnapResult {
  data: Buffer
  width: number
  height: number
  /** Fraction of pixels that ended up closer to their palette colour than the source. */
  dominance: number
  /** Palette colours that took a large share of the image. */
  usage: Array<{ name: string; share: number }>
}

export function snapPixels(
  rgba: Buffer,
  width: number,
  height: number,
  allowed: PaletteColor[],
  options: SnapOptions = {},
): SnapResult {
  const strength = options.strength ?? SNAP_BASE
  const seed = options.seed ?? 1
  const colors = allowed.map((c) => hexToRgb(c.hex))
  const out = Buffer.from(rgba)
  const usage = new Array<number>(allowed.length).fill(0)
  let dominanceSum = 0

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const a = rgba[i + 3]!
      if (a === 0) continue

      const r = rgba[i]!
      const g = rgba[i + 1]!
      const b = rgba[i + 2]!

      const idx = nearestIndex(r, g, b, colors)
      const [pr, pg, pb] = colors[idx]!
      usage[idx] = (usage[idx] ?? 0) + 1

      // 70% to the palette colour, 30% preserved, shaped by brush noise.
      const mix = Math.max(0, Math.min(1, strength + SNAP_RANGE * (fbm(x, y, seed) - 0.5) * 2))

      out[i] = Math.round(r + (pr - r) * mix)
      out[i + 1] = Math.round(g + (pg - g) * mix)
      out[i + 2] = Math.round(b + (pb - b) * mix)

      const before = 2 * (r - pr) ** 2 + 4 * (g - pg) ** 2 + 3 * (b - pb) ** 2
      const nr = out[i]!
      const ng = out[i + 1]!
      const nb = out[i + 2]!
      const after = 2 * (nr - pr) ** 2 + 4 * (ng - pg) ** 2 + 3 * (nb - pb) ** 2
      dominanceSum += before === 0 ? 1 : after / before
    }
  }

  const total = width * height
  return {
    data: out,
    width,
    height,
    dominance: total > 0 ? dominanceSum / total : 0,
    usage: allowed
      .map((c, i) => ({ name: c.name, share: (usage[i] ?? 0) / total }))
      .filter((u) => u.share > 0.001)
      .sort((a, b) => b.share - a.share),
  }
}

export async function snapImage(
  input: string | Buffer,
  era: EraId | undefined,
  options: SnapOptions = {},
): Promise<{ buffer: Buffer; result: Omit<SnapResult, 'data' | 'width' | 'height'> }> {
  const palette = readJson<PaletteFile>(PATHS.palette)
  const allowed = paletteForEra(palette, era)

  const image = sharp(input).ensureAlpha()
  const { data, info } = await image.raw().toBuffer({ resolveWithObject: true })
  const result = snapPixels(data, info.width, info.height, allowed, options)
  const buffer = await sharp(result.data, {
    raw: { width: result.width, height: result.height, channels: 4 },
  })
    .png()
    .toBuffer()

  return { buffer, result: { dominance: result.dominance, usage: result.usage } }
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function parseArgs(argv: string[]): { input?: string; out?: string; era?: EraId } {
  const get = (flag: string) => {
    const i = argv.indexOf(flag)
    return i >= 0 ? argv[i + 1] : undefined
  }
  return { input: get('--in'), out: get('--out'), era: get('--era') as EraId | undefined }
}

async function main(): Promise<void> {
  const { input, out, era } = parseArgs(process.argv)
  if (!input) {
    console.error('usage: palette-snap --in <file.png|dir> [--out <file|dir>] [--era <era>]')
    process.exitCode = 1
    return
  }

  const files = existsSync(input) && input.endsWith('.png') ? [input] : collectPngs(input)
  if (files.length === 0) {
    console.error(`no PNGs found in ${input}`)
    process.exitCode = 1
    return
  }

  const outDir = out ?? OUT_DIR
  if (!outDir.endsWith('.png')) mkdirSync(outDir, { recursive: true })

  for (const file of files) {
    const target = outDir.endsWith('.png') ? outDir : join(outDir, basename(file))
    const { buffer, result } = await snapImage(readFileSync(file), era, {
      seed: hashString(basename(file)),
    })
    mkdirSync(resolve(target, '..'), { recursive: true })
    await sharp(buffer).toFile(target)
    const top = result.usage
      .slice(0, 3)
      .map((u) => `${u.name} ${(u.share * 100).toFixed(0)}%`)
      .join(', ')
    console.log(
      `${basename(file)} -> ${target}  dominance ${(result.dominance * 100).toFixed(0)}%  [${top}]`,
    )
  }
}

function collectPngs(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.png'))
    .map((e) => join(dir, e.name))
    .sort()
}

const invokedDirectly = process.argv[1]?.endsWith('palette-snap.ts') ?? false
if (invokedDirectly) {
  main().catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
}
