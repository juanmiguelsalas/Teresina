/**
 * Era grade — the second post-process pass.
 *
 * §10.3 gives a saturation, a tint overlay and a mood per era. In the running
 * game this is a PixiJS ColorMatrixFilter on the *world* layer only, never over
 * the UI. Offline it bakes the same numbers into the PNG so exported art and
 * the live game agree.
 *
 *   npx tsx tools/art/era-grade.ts --in <file.png|dir> --out <file|dir> --era e3
 */
import { readdirSync, mkdirSync, existsSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import sharp from 'sharp'
import {
  OUT_DIR,
  PATHS,
  hexToRgb,
  readJson,
  type EraId,
  type EraGrade,
  type PaletteFile,
} from './lib.js'

export function gradeFor(
  grade: EraGrade,
): (rgb: [number, number, number]) => [number, number, number] {
  const sat = grade.saturation
  const tint = grade.tint ? hexToRgb(grade.tint) : null
  const alpha = grade.tintAlpha

  return ([r, g, b]) => {
    let out: [number, number, number] = [r, g, b]

    // Saturation about perceptual luma (Rec. 601).
    const luma = 0.299 * r + 0.587 * g + 0.114 * b
    out = [luma + (out[0] - luma) * sat, luma + (out[1] - luma) * sat, luma + (out[2] - luma) * sat]

    // Contrast about mid grey.
    if (grade.contrast !== 0) {
      out = out.map((c) => 128 + (c - 128) * (1 + grade.contrast)) as [number, number, number]
    }

    if (tint) {
      out = [
        out[0] + (tint[0] - out[0]) * alpha,
        out[1] + (tint[1] - out[1]) * alpha,
        out[2] + (tint[2] - out[2]) * alpha,
      ]
    }

    // Gamma last, so a lifted shadow stays lifted after the tint.
    if (grade.gamma !== 1) {
      out = out.map((c) => 255 * Math.pow(Math.max(0, c) / 255, grade.gamma)) as [
        number,
        number,
        number,
      ]
    }

    return out
  }
}

export async function gradeImage(input: string | Buffer, era: EraId): Promise<Buffer> {
  const palette = readJson<PaletteFile>(PATHS.palette)
  const grade = palette.grading[era]
  if (!grade) throw new Error(`no grading defined for era "${era}"`)

  const fn = gradeFor(grade)
  const image = sharp(input).ensureAlpha()
  const { data, info } = await image.raw().toBuffer({ resolveWithObject: true })
  const out = Buffer.from(data)

  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = fn([data[i]!, data[i + 1]!, data[i + 2]!])
    out[i] = Math.max(0, Math.min(255, Math.round(r)))
    out[i + 1] = Math.max(0, Math.min(255, Math.round(g)))
    out[i + 2] = Math.max(0, Math.min(255, Math.round(b)))
  }

  return sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png()
    .toBuffer()
}

function parseArgs(argv: string[]) {
  const get = (flag: string) => {
    const i = argv.indexOf(flag)
    return i >= 0 ? argv[i + 1] : undefined
  }
  return { input: get('--in'), out: get('--out'), era: get('--era') as EraId | undefined }
}

async function main(): Promise<void> {
  const { input, out, era } = parseArgs(process.argv)
  if (!input || !era) {
    console.error('usage: era-grade --in <file.png|dir> --out <file|dir> --era <era>')
    process.exitCode = 1
    return
  }

  const files = input.endsWith('.png') && existsSync(input) ? [input] : collectPngs(input)
  const outDir = out ?? OUT_DIR
  if (!outDir.endsWith('.png')) mkdirSync(outDir, { recursive: true })

  for (const file of files) {
    const target = outDir.endsWith('.png') ? outDir : join(outDir, basename(file))
    const buffer = await gradeImage(readFileSync(file), era)
    await sharp(buffer).toFile(target)
    console.log(`${basename(file)} [${era}] -> ${target}`)
  }
}

function collectPngs(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.png'))
    .map((e) => join(dir, e.name))
    .sort()
}

if (process.argv[1]?.endsWith('era-grade.ts')) {
  main().catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
}
