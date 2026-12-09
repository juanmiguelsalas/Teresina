import sharp from 'sharp'

/** Pixel diff between two captures of the same canvas frame. */

const [a, b] = process.argv.slice(2)

if (!a || !b) {
  console.error('usage: postfx-diff <png-a> <png-b>')
  process.exit(1)
}

const ra = await sharp(a).raw().toBuffer({ resolveWithObject: true })
const rb = await sharp(b).raw().toBuffer({ resolveWithObject: true })

if (ra.info.width !== rb.info.width || ra.info.height !== rb.info.height) {
  console.error('size mismatch')
  process.exit(1)
}

const n = ra.info.width * ra.info.height
const ca = ra.info.channels
const cb = rb.info.channels

let changed = 0
let sum = 0
let max = 0
for (let i = 0; i < n; i++) {
  const ia = i * ca
  const ib = i * cb
  const da = Math.abs(ra.data[ia]! - rb.data[ib]!)
  const db = Math.abs(ra.data[ia + 1]! - rb.data[ib + 1]!)
  const dc = Math.abs(ra.data[ia + 2]! - rb.data[ib + 2]!)
  const d = (da + db + dc) / 3
  if (d > 2) {
    changed++
    sum += d
    if (d > max) {
      max = d
    }
  }
}

console.log(
  JSON.stringify(
    {
      changedPixels: changed,
      changedShare: +(changed / n).toFixed(4),
      meanDelta: +(sum / Math.max(changed, 1)).toFixed(2),
      maxDelta: +max.toFixed(2),
    },
    null,
    2,
  ),
)
