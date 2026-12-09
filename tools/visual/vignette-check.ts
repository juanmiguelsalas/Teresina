import sharp from 'sharp'

/** Vignette check: ratio (grade-on / grade-off) by radial band, all pixels. */
const [vig, base] = process.argv.slice(2)

if (!vig || !base) {
  console.error('usage: vignette-check <on.png> <off.png>')
  process.exit(1)
}

const ra = await sharp(vig).raw().toBuffer({ resolveWithObject: true })
const rb = await sharp(base).raw().toBuffer({ resolveWithObject: true })
const w = ra.info.width
const h = ra.info.height
const ch = ra.info.channels
const bands = 5
const sums: Array<[number, number]> = Array.from({ length: bands }, () => [0, 0])
const counts: number[] = new Array(bands).fill(0)
const maxR = Math.hypot(w / 2, h / 2)

for (let y = 0; y < h; y += 4) {
  for (let x = 0; x < w; x += 4) {
    const i = (y * w + x) * ch
    const r = Math.hypot(x - w / 2, y - h / 2) / maxR
    const b = Math.min(bands - 1, Math.floor(r * bands))
    const la = (ra.data[i]! + ra.data[i + 1]! + ra.data[i + 2]!) / 3
    const lb = (rb.data[i]! + rb.data[i + 1]! + rb.data[i + 2]!) / 3
    sums[b]![0] += la
    sums[b]![1] += lb
    counts[b]!++
  }
}

console.log(
  JSON.stringify(
    sums.map((s, b) => ({
      band: `${(b / bands).toFixed(1)}-${((b + 1) / bands).toFixed(1)}`,
      pixels: counts[b],
      ratio: +(s[0] / Math.max(s[1], 1)).toFixed(4),
    })),
    null,
    2,
  ),
)
