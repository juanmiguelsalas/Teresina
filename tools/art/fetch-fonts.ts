/**
 * Fetches the §10.6 fonts into assets/fonts/ and verifies them.
 *
 * Run once, and again whenever a licence needs re-checking:
 *
 *   npx tsx tools/art/fetch-fonts.ts
 *   npx tsx tools/art/fetch-fonts.ts --check    # verify only, no downloads
 *
 * Sources are the canonical google/fonts repository rather than the
 * fonts.googleapis.com CSS API: the API serves subsetted files in whatever
 * format the User-Agent implies (woff2 for a modern UA, EOT for a very old
 * one), and the subset would break the offline text compositing that
 * tools/art/text-composite.ts depends on. These are the full upstream files.
 *
 * Every font here is SIL Open Font License 1.1. This script downloads each
 * OFL.txt alongside the binary and records its copyright line, so §16.2's
 * "verify each licence" item is a file in the repo rather than a memory.
 */
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { FONT_DIR } from './lib.js'

const REPO = 'https://raw.githubusercontent.com/google/fonts/main/ofl'

interface FontSpec {
  slot: 'title' | 'body' | 'log_bepi' | 'log_nina' | 'log_ivo' | 'log_marta'
  family: string
  dir: string
  /** Upstream file, URL-encoded because variable fonts carry brackets. */
  upstream: string
  /** The canonical name this project stores it under. */
  saveAs: string
  variable?: boolean
}

const FONTS: FontSpec[] = [
  {
    slot: 'title',
    family: 'IM Fell English',
    dir: 'imfellenglish',
    upstream: 'IMFeENrm28P.ttf',
    saveAs: 'IMFellEnglish-Regular.ttf',
  },
  {
    // Phase 3 of docs/UI_MODERNIZATION_PLAN.md: the stylesheet self-hosts its
    // web fonts, and the UI renders italics (.tagline, the coin unit), so the
    // italic face ships beside the roman one instead of being left to the
    // browser to fake.
    slot: 'title',
    family: 'IM Fell English',
    dir: 'imfellenglish',
    upstream: 'IMFeENit28P.ttf',
    saveAs: 'IMFellEnglish-Italic.ttf',
  },
  {
    slot: 'body',
    family: 'EB Garamond',
    dir: 'ebgaramond',
    upstream: 'EBGaramond[wght].ttf',
    saveAs: 'EBGaramond-Regular.ttf',
    variable: true,
  },
  {
    slot: 'body',
    family: 'EB Garamond',
    dir: 'ebgaramond',
    upstream: 'EBGaramond-Italic[wght].ttf',
    saveAs: 'EBGaramond-Italic.ttf',
    variable: true,
  },
  {
    slot: 'log_bepi',
    family: 'Reenie Beanie',
    dir: 'reeniebeanie',
    upstream: 'ReenieBeanie.ttf',
    saveAs: 'ReenieBeanie-Regular.ttf',
  },
  {
    slot: 'log_nina',
    family: 'Caveat',
    dir: 'caveat',
    upstream: 'Caveat[wght].ttf',
    saveAs: 'Caveat-Regular.ttf',
    variable: true,
  },
  {
    slot: 'log_ivo',
    family: 'Patrick Hand',
    dir: 'patrickhand',
    upstream: 'PatrickHand-Regular.ttf',
    saveAs: 'PatrickHand-Regular.ttf',
  },
  {
    slot: 'log_marta',
    family: 'Kalam',
    dir: 'kalam',
    upstream: 'Kalam-Regular.ttf',
    saveAs: 'Kalam-Regular.ttf',
  },
  {
    // The UI sets Kalam inside <b> (event names in the log, the stop reason),
    // which asks for 700; ship the real face instead of letting the browser
    // synthesize it from the Regular.
    slot: 'log_marta',
    family: 'Kalam',
    dir: 'kalam',
    upstream: 'Kalam-Bold.ttf',
    saveAs: 'Kalam-Bold.ttf',
  },
]

/** TrueType starts 0x00010000, 'true', or 'ttcf'. OpenType-CFF starts 'OTTO'. */
function isTrueType(buffer: Buffer): boolean {
  if (buffer.length < 4) return false
  const magic = buffer.subarray(0, 4).toString('hex')
  return (
    magic === '00010000' || magic === '74727565' || magic === '74746366' || magic === '4f54544f'
  )
}

function url(path: string): string {
  // Variable font filenames contain [], which must be escaped in a URL.
  return `${REPO}/${path.split('/').map(encodeURIComponent).join('/')}`
}

async function fetchBuffer(target: string): Promise<Buffer | null> {
  const response = await fetch(target)
  if (!response.ok) {
    console.error(`  ! ${response.status} ${response.statusText} for ${target}`)
    return null
  }
  return Buffer.from(await response.arrayBuffer())
}

/**
 * Pull the copyright holder and licence name out of an OFL.txt.
 *
 * The OFL header writes "Copyright (c) 2011 Igino Marini", so a regex that
 * grabs the first parenthesised group returns "c" and nothing useful. Take the
 * whole paragraph instead: from "Copyright" up to a blank line.
 */
function readLicence(text: string): { copyright: string; licence: string } {
  const start = text.search(/copyright/i)
  let copyright = 'unknown'
  if (start >= 0) {
    const paragraph = text
      .slice(start)
      .split(/\n\s*\n/)[0]!
      .replace(/\s+/g, ' ')
      .trim()
    copyright = paragraph.slice(0, 200)
  }
  const licence = /SIL OPEN FONT LICENSE Version 1\.1/i.test(text)
    ? 'SIL Open Font License 1.1'
    : /APACHE LICENSE/i.test(text)
      ? 'Apache License 2.0'
      : /MIT/i.test(text)
        ? 'MIT'
        : 'UNRECOGNISED'
  return { copyright, licence }
}

async function main(): Promise<void> {
  const checkOnly = process.argv.includes('--check')
  mkdirSync(FONT_DIR, { recursive: true })

  const rows: {
    slot: string
    family: string
    file: string
    bytes: number
    licence: string
    copyright: string
    note?: string
  }[] = []
  let failures = 0

  for (const font of FONTS) {
    const dest = join(FONT_DIR, font.saveAs)
    const licencePath = join(FONT_DIR, `${font.saveAs}.OFL.txt`)

    if (checkOnly && !existsSync(dest)) {
      console.error(`  x ${font.family}: ${font.saveAs} is missing`)
      failures++
      continue
    }

    if (!checkOnly) {
      const buffer = await fetchBuffer(url(`${font.dir}/${font.upstream}`))
      if (!buffer) {
        failures++
        continue
      }
      if (!isTrueType(buffer)) {
        console.error(
          `  x ${font.family}: downloaded ${buffer.length} bytes but it is not a TrueType font. ` +
            `Expected a full upstream file, not a subset or an EOT.`,
        )
        failures++
        continue
      }
      if (buffer.length < 5000) {
        console.error(
          `  x ${font.family}: only ${buffer.length} bytes, which is too small to be a full font`,
        )
        failures++
        continue
      }
      writeFileSync(dest, buffer)

      const licence = await fetchBuffer(url(`${font.dir}/OFL.txt`))
      if (licence) writeFileSync(licencePath, licence)
      else console.error(`  ! ${font.family}: could not fetch OFL.txt`)
    }

    const bytes = readFileSync(dest).length
    if (!isTrueType(readFileSync(dest))) {
      console.error(`  x ${font.family}: on-disk file is not a TrueType font`)
      failures++
      continue
    }

    let licence = 'MISSING'
    let copyright = 'unknown'
    if (existsSync(licencePath)) {
      const parsed = readLicence(readFileSync(licencePath, 'utf8'))
      licence = parsed.licence
      copyright = parsed.copyright
    } else {
      console.error(`  ! ${font.family}: no OFL.txt beside the binary`)
    }

    rows.push({
      slot: font.slot,
      family: font.family,
      file: font.saveAs,
      bytes,
      licence,
      copyright,
      note: font.variable ? 'variable weight, defaults to 400' : undefined,
    })
  }

  console.log(`\n§10.6 fonts in ${FONT_DIR}\n`)
  for (const row of rows) {
    console.log(
      `  ${row.family.padEnd(18)} ${String(Math.round(row.bytes / 1024)).padStart(4)} KB  ${row.licence}`,
    )
    console.log(`  ${''.padEnd(18)} ${row.copyright.slice(0, 70)}`)
    if (row.note) console.log(`  ${''.padEnd(18)} ${row.note}`)
  }

  // A machine-readable record, so the §16.2 licence check is auditable.
  const record = {
    $comment:
      'Generated by tools/art/fetch-fonts.ts. §10.6 of the design guide, licences per the §16.2 checklist.',
    verified: new Date().toISOString().slice(0, 10),
    source: 'https://github.com/google/fonts',
    fonts: rows,
  }
  writeFileSync(join(FONT_DIR, 'LICENSES.json'), JSON.stringify(record, null, 2) + '\n', 'utf8')
  console.log(`\n  wrote ${join(FONT_DIR, 'LICENSES.json')}`)

  const unrecognised = rows.filter((r) => r.licence === 'MISSING' || r.licence === 'UNRECOGNISED')
  if (unrecognised.length) {
    console.error(
      `\n${unrecognised.length} font(s) without a recognised licence — block the release (§16.2).`,
    )
    process.exitCode = 1
  } else if (failures) {
    console.error(`\n${failures} failure(s).`)
    process.exitCode = 1
  } else {
    console.log(`\nok — ${rows.length} fonts, all under a recognised licence.`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
