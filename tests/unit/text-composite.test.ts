import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import { FONT_DIR, PATHS, readJson, type PaletteFile } from '../../tools/art/lib.js'
import {
  buildSvg,
  compositeJobs,
  jobsForKey,
  loadFont,
  missingFonts,
  sanitisePath,
  textToPath,
} from '../../tools/art/text-composite.js'

const palette = readJson<PaletteFile>(PATHS.palette)

describe('§10.6 fonts', () => {
  it('are all present in assets/fonts', () => {
    expect(missingFonts(palette)).toEqual([])
  })

  it('are committed with their licences beside them', () => {
    const licences = readJson<{ fonts: { file: string; licence: string; copyright: string }[] }>(
      join(FONT_DIR, 'LICENSES.json'),
    )
    // Six §10.6 slots plus the UI's italic faces (IM Fell English Italic,
    // EB Garamond Italic) and Kalam Bold, added with the self-hosted web
    // fonts — every file still individually licence-audited below.
    expect(licences.fonts).toHaveLength(9)
    for (const font of licences.fonts) {
      expect(font.licence, `${font.file} licence`).toBe('SIL Open Font License 1.1')
      expect(font.copyright, `${font.file} has no copyright holder`).not.toBe('unknown')
      expect(existsSync(join(FONT_DIR, font.file))).toBe(true)
      expect(
        existsSync(join(FONT_DIR, `${font.file}.OFL.txt`)),
        `${font.file} has no OFL.txt`,
      ).toBe(true)
    }
  })

  it('are real TrueType binaries, not HTML error pages', () => {
    const files = [
      'IMFellEnglish-Regular.ttf',
      'EBGaramond-Regular.ttf',
      'ReenieBeanie-Regular.ttf',
      'Caveat-Regular.ttf',
      'PatrickHand-Regular.ttf',
      'Kalam-Regular.ttf',
    ]
    for (const file of files) {
      const buffer = readFileSync(join(FONT_DIR, file))
      expect(buffer.length, `${file} is too small`).toBeGreaterThan(5000)
      const magic = buffer.subarray(0, 4).toString('hex')
      expect(
        ['00010000', '74727565', '74746366', '4f54544f'],
        `${file} is not a TrueType/OpenType file (magic ${magic})`,
      ).toContain(magic)
    }
  })
})

describe('text compositing', () => {
  it('bakes glyphs into paths rather than referencing a font', () => {
    const svg = buildSvg(jobsForKey('boat.name_board', palette), 1024, 590, palette)
    // librsvg ignores an @font-face with a data URI, so the text must be
    // outlines. A <text> element here means the host's default serif.
    expect(svg).toContain('<path d="')
    expect(svg).not.toContain('<text')
    expect(svg).not.toContain('@font-face')
    expect(svg).not.toContain('font-family')
    // "TERESINA" in IM Fell English is a few hundred path commands, not a
    // base64 blob of the whole 190 KB face.
    expect(svg.length).toBeGreaterThan(1000)
    expect(svg.length).toBeLessThan(100_000)
  })

  it('renders each §10.6 font distinctly, proving none of them fall back', async () => {
    // This is the check that matters. Comparing family *names* is worthless:
    // librsvg happily substitutes a default for a missing face, and the first
    // version of this tool did exactly that for all six fonts. Only the
    // rendered ink actually tells you which face you got.
    const slots = ['title', 'body', 'log_bepi', 'log_nina', 'log_ivo', 'log_marta'] as const
    const inks: number[] = []

    for (const slot of slots) {
      const svg = buildSvg(
        [
          {
            key: 'test',
            text: 'Out at four, Bepi',
            color: '#FFFFFF',
            fontSlot: slot,
            size: 70,
            x: 400,
            y: 110,
            anchor: 'start',
          },
        ],
        800,
        160,
        palette,
      )
      const buffer = await sharp(Buffer.from(svg)).png().toBuffer()
      const { data } = await sharp(buffer).raw().toBuffer({ resolveWithObject: true })
      let ink = 0
      for (let i = 0; i < data.length; i += 4) {
        if (data[i]! > 200 && data[i + 3]! > 128) ink++
      }
      expect(ink, `${slot} rendered nothing at all`).toBeGreaterThan(100)
      inks.push(ink)
    }

    // Six fonts, six distinct covers. A shared fallback would collapse this to
    // one value, which is exactly the bug this test exists to catch.
    expect(new Set(inks).size, `fonts collapsed to identical renders: ${inks}`).toBe(slots.length)
  })

  it('renders the name board with salt-white lettering on a pitch-black plate', async () => {
    const jobs = jobsForKey('boat.name_board', palette)
    expect(jobs).toHaveLength(1)
    expect(jobs[0]!.text).toBe('TERESINA')
    expect(jobs[0]!.fontSlot).toBe('title')

    const buffer = await compositeJobs(null, jobs, 1024, 590, palette)
    const { data, info } = await sharp(buffer).raw().toBuffer({ resolveWithObject: true })

    expect(info.width).toBe(1024)
    expect(info.height).toBe(590)

    // Salt white pixels are the lettering; without them nothing was drawn.
    let salt = 0
    let pitch = 0
    for (let i = 0; i < data.length; i += 4) {
      const [r, g, b] = [data[i]!, data[i + 1]!, data[i + 2]!]
      if (r > 220 && g > 215 && b > 200) salt++
      if (r < 45 && g < 45 && b < 40) pitch++
    }
    expect(salt, 'no salt-white lettering rendered').toBeGreaterThan(2000)
    expect(pitch, 'no pitch-black plate rendered').toBeGreaterThan(50_000)
    // The lettering is a minority of the plate: it is text, not a solid block.
    expect(salt).toBeLessThan(pitch)
  })

  it('repairs malformed outline coordinates instead of dropping the word', () => {
    // Regression: opentype.js emits a literal NaN for one point in the leg of
    // the R in IM Fell English. librsvg does not reject that path — it stops
    // parsing the rest of the d attribute, so every letter after the R silently
    // vanished and the board read "TERE". A name board that says TERE is worse
    // than a slightly wrong leg.
    const repaired = sanitisePath('M10 10LNaN 20L30 30')
    expect(repaired.repaired).toBe(true)
    expect(repaired.path).not.toMatch(/NaN|Infinity|undefined/)
    expect(sanitisePath('M10 10L20 20').repaired).toBe(false)

    // And the real string must come through whole.
    const job = jobsForKey('boat.name_board', palette)[0]!
    const { path } = textToPath(job, loadFont(job.fontSlot, palette))
    expect(path).not.toMatch(/NaN|Infinity|undefined/)
    expect((path.match(/M/g) ?? []).length).toBeGreaterThanOrEqual(8)
  })

  it('fits the name board lettering inside its plate', () => {
    // The board is a fixed object; the name is not allowed to run off the end
    // of it. A fixed point size overflows by ~40%, so this proves the auto-fit
    // converges.
    const job = jobsForKey('boat.name_board', palette)[0]!
    const { width } = textToPath(job, loadFont(job.fontSlot, palette))
    const plate = job.plate!

    expect(job.maxWidth).toBeGreaterThan(0)
    expect(
      width,
      `lettering is ${width.toFixed(0)}px, over the ${job.maxWidth}px budget`,
    ).toBeLessThanOrEqual(job.maxWidth!)
    // ...and it sits inside the drawn plate, not just inside its own budget.
    expect(job.x - width / 2).toBeGreaterThanOrEqual(plate.x)
    expect(job.x + width / 2).toBeLessThanOrEqual(plate.x + plate.width)
  })

  it('uses a different face for the two logbook handwritings', async () => {
    // §8.3: Bepi, Nina, Ivo and Marta each write the logbook differently, and
    // that difference is a narrative device. Same string, two slots, two faces.
    const render = async (slot: 'log_bepi' | 'log_ivo') =>
      sharp(
        Buffer.from(
          buildSvg(
            [
              {
                key: 'test',
                text: '12 Oct. Out at four.',
                color: '#EFE8DA',
                fontSlot: slot,
                size: 60,
                x: 300,
                y: 100,
                anchor: 'middle',
              },
            ],
            600,
            140,
            palette,
          ),
        ),
      )
        .png()
        .toBuffer()

    const bepi = await sharp(await render('log_bepi'))
      .raw()
      .toBuffer()
    const ivo = await sharp(await render('log_ivo'))
      .raw()
      .toBuffer()
    expect(bepi.equals(ivo)).toBe(false)
  })
})
