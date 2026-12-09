import sharp from 'sharp'

/**
 * Alpha-aware probe for the Cartapesta canvas screenshots.
 *
 * Reports luminance over rendered (opaque) pixels only, the center-vs-edge
 * falloff that the vignette should produce, and the number of distinct
 * luminance levels (film grain adds fine levels).
 */

interface Stats {
  rendered: number
  center: number
  edge: number
  falloff: number
  distinctLevels: number
  mean: number
}

const file = process.argv[2]

if (!file) {
  console.error('usage: postfx-probe <png>')
  process.exit(1)
}

const { data, info } = await sharp(file)
  .raw()
  .toBuffer({ resolveWithObject: true })
  .then((r) => ({ data: r.data, info: r.info }))

const w = info.width
const h = info.height
const ch = info.channels

function luminance(x: number, y: number): { lum: number; alpha: number } {
  const i = (y * w + x) * ch
  const a = ch >= 4 ? data[i + 3]! / 255 : 1
  return {
    lum: (data[i]! * 0.2126 + data[i + 1]! * 0.7152 + data[i + 2]! * 0.0722) / 255,
    alpha: a,
  }
}

function region(x0: number, y0: number, x1: number, y1: number): { sum: number; n: number } {
  let sum = 0
  let n = 0
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const { lum, alpha } = luminance(x, y)
      if (alpha > 0.9) {
        sum += lum
        n++
      }
    }
  }
  return { sum, n }
}

const cx = Math.floor(w / 2)
const cy = Math.floor(h / 2)
const rIn = Math.floor(Math.min(w, h) * 0.18)
const rOut = Math.floor(Math.min(w, h) * 0.34)

const inner = region(cx - rIn, cy - rIn, cx + rIn, cy + rIn)
const outer = region(cx - rOut, cy - rOut, cx + rOut, cy + rOut)

const levels = new Set<number>()
let rendered = 0
let sum = 0
for (let y = 0; y < h; y += 2) {
  for (let x = 0; x < w; x += 2) {
    const { lum, alpha } = luminance(x, y)
    if (alpha > 0.9) {
      rendered++
      sum += lum
      levels.add(Math.round(lum * 96))
    }
  }
}

const stats: Stats = {
  rendered,
  center: inner.n ? inner.sum / inner.n : 0,
  edge: outer.n ? (outer.sum - inner.sum) / Math.max(outer.n - inner.n, 1) : 0,
  falloff:
    inner.n && outer.n - inner.n > 0
      ? inner.sum / inner.n / ((outer.sum - inner.sum) / (outer.n - inner.n))
      : 0,
  distinctLevels: levels.size,
  mean: rendered ? sum / rendered : 0,
}

console.log(JSON.stringify(stats, null, 2))
