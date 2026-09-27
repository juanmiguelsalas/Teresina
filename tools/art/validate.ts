/**
 * Content validation — `npm run content:check`.
 *
 * §13.6 makes this a build-time gate for the game's content. M0 extends the
 * same idea to art content: every asset key the game can reference must exist
 * in the manifest, every prompt must compose, and nothing may ask an image
 * model to spell.
 *
 * Errors fail the build. Warnings are reported and do not.
 *
 *   npx tsx tools/art/validate.ts
 *   npx tsx tools/art/validate.ts --strict   # warnings become errors
 */
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import {
  ART_DIR,
  FONT_DIR,
  OUT_DIR,
  PATHS,
  composeAsset,
  paletteForEra,
  readJson,
  requestsText,
  seedFor,
  unresolvedTokens,
  type ManifestFile,
  type PaletteFile,
  type PromptsFile,
} from './lib.js'

const errors: string[] = []
const warnings: string[] = []
const strict = process.argv.includes('--strict')

function fail(message: string): void {
  errors.push(message)
}
function warn(message: string): void {
  warnings.push(message)
}

const palette = readJson<PaletteFile>(PATHS.palette)
const prompts = readJson<PromptsFile>(PATHS.prompts)
const manifest = readJson<ManifestFile>(PATHS.manifest)

const HEX = /^#[0-9A-F]{6}$/
const allowedTextBlocks = new Set(Object.keys(prompts.$textExceptionBlocks ?? {}))

// ---------------------------------------------------------------------------
// Palette
// ---------------------------------------------------------------------------

const seenColourNames = new Set<string>()
for (const color of palette.colors) {
  if (!HEX.test(color.hex)) fail(`palette: ${color.name} has a malformed hex "${color.hex}"`)
  if (seenColourNames.has(color.name)) fail(`palette: duplicate colour name "${color.name}"`)
  seenColourNames.add(color.name)
  if (!palette.eraOrder.includes(color.minEra)) {
    fail(`palette: ${color.name} has an unknown minEra "${color.minEra}"`)
  }
  if (palette.syntheticOnly.includes(color.name) && !/synthetic sails only/i.test(color.use)) {
    fail(`palette: ${color.name} is marked synthetic but its use is "${color.use}"`)
  }
}
if (palette.colors.length !== 12) {
  warn(`palette: §10.2 defines 12 colours, found ${palette.colors.length}`)
}

// Every synthetic colour must be gated to Era III or later, since the guide
// introduces synthetic sailcloth there (§6.3).
for (const name of palette.syntheticOnly) {
  const color = palette.colors.find((c) => c.name === name)
  if (!color) {
    fail(`palette: syntheticOnly lists "${name}" but no such colour exists`)
    continue
  }
  if (palette.eraOrder.indexOf(color.minEra) < palette.eraOrder.indexOf('e3')) {
    fail(`palette: synthetic colour "${name}" is available before Era III`)
  }
}

// ---------------------------------------------------------------------------
// Prompts
// ---------------------------------------------------------------------------

for (const [name, template] of Object.entries(prompts.templates)) {
  if (name.startsWith('$')) continue

  for (const blockName of template.blocks) {
    if (!prompts.blocks[blockName]) fail(`prompt template "${name}": unknown block "${blockName}"`)
  }

  const isGenerative = template.class !== 'C'
  const blockNames = template.blocks

  if (isGenerative) {
    if (!blockNames.includes('STYLE')) {
      fail(`prompt template "${name}": every generative template must use STYLE (§10.1)`)
    }
    if (!blockNames.some((b) => b === 'NEGATIVE' || b === 'NEGATIVE_NO_TEXT')) {
      fail(`prompt template "${name}": every generative template must use a NEGATIVE block`)
    }
    if (!template.body) {
      fail(`prompt template "${name}": generative template has no body, so its vars are never used`)
    }
  } else if (blockNames.length > 0) {
    fail(`prompt template "${name}": class C never reaches a model and must have no prompt blocks`)
  }

  // Every token used anywhere must have a default or be supplied per asset.
  const used = new Set<string>()
  for (const body of [template.body ?? '', template.tail ?? '']) {
    for (const token of unresolvedTokens(body)) used.add(token)
  }
  for (const token of used) {
    if (!(token in template.vars)) {
      fail(
        `prompt template "${name}": body uses {{${token}}} but no asset is required to supply it`,
      )
    }
  }
}

for (const [name, body] of Object.entries(prompts.blocks)) {
  if (name.startsWith('$')) continue
  if (name === 'NEGATIVE' || name === 'NEGATIVE_NO_TEXT') {
    if (!/caption|lettering|typography/i.test(body)) {
      fail(`block "${name}": must exclude text, but no text-exclusion term is present`)
    }
    continue
  }
  if (allowedTextBlocks.has(name)) continue
  if (requestsText(body)) {
    fail(
      `block "${name}" asks for text. Add it to $textExceptionBlocks with a reason, or render the text in text-composite.ts.`,
    )
  }
}

for (const name of allowedTextBlocks) {
  if (!prompts.blocks[name]) fail(`$textExceptionBlocks lists "${name}" but no such block exists`)
  if (!prompts.$textExceptionBlocks?.[name]) {
    fail(`$textExceptionBlocks lists "${name}" without a stated reason`)
  }
}

// ---------------------------------------------------------------------------
// Manifest
// ---------------------------------------------------------------------------

const seenKeys = new Set<string>()
let ready = 0
let pending = 0
const classCounts: Record<string, number> = {}

for (const spec of manifest.assets) {
  if (seenKeys.has(spec.key)) fail(`manifest: duplicate asset key "${spec.key}"`)
  seenKeys.add(spec.key)

  const template = prompts.templates[spec.template]
  if (!template) {
    fail(`manifest: ${spec.key} references unknown template "${spec.template}"`)
    continue
  }

  for (const blockName of spec.blocks ?? []) {
    if (!prompts.blocks[blockName]) {
      fail(`manifest: ${spec.key} references unknown block "${blockName}"`)
    }
  }

  if (!Array.isArray(spec.post)) {
    fail(`manifest: ${spec.key} has no post pipeline`)
  }

  if (!spec.license || !spec.license.model || !spec.license.date) {
    fail(`manifest: ${spec.key} is missing provenance (model, date)`)
  }
  // Only nag once there is actually something to look at. At M0 nothing has
  // been generated, so "unreviewed" is the correct state for every asset and
  // warning 224 times would train everyone to ignore this line.
  if (spec.license?.reviewer === 'unreviewed' && spec.status === 'ready') {
    const generated =
      (spec.post ?? []).some((step) => step === 'palette_snap' || step === 'era_grade') &&
      existsSync(join(OUT_DIR, `${spec.key}.png`))
    if (generated) {
      warn(`manifest: ${spec.key} has a generated file but no reviewer signed off on it`)
    }
  }

  if (spec.status === 'ready') ready++
  else pending++

  let composedClass: string
  try {
    const entry = composeAsset(spec, prompts)
    composedClass = entry.class
    classCounts[composedClass] = (classCounts[composedClass] ?? 0) + 1

    if (composedClass !== 'C') {
      for (const token of unresolvedTokens(entry.prompt)) {
        fail(`manifest: ${spec.key} composes with an unresolved {{${token}}}`)
      }
      // Guards the family of bugs where a template appends a word that the
      // var already contains, composing to "warm expression expression".
      const doubled = entry.prompt.match(/\b([a-z]{3,})\s+\1\b/i)
      if (doubled) {
        fail(`manifest: ${spec.key} composes with a doubled word: "${doubled[0]}"`)
      }
      for (const ref of spec.refs ?? []) {
        if (!seenKeys.has(ref) && !manifest.assets.some((a) => a.key.startsWith(`${ref}@`))) {
          fail(`manifest: ${spec.key} references a missing reference image "${ref}"`)
        }
      }
    }

    if (spec.variants) {
      const distinct = new Set<string>()
      for (const [variant, overrides] of Object.entries(spec.variants)) {
        const v = composeAsset(spec, prompts, overrides)
        distinct.add(v.prompt)
        for (const token of unresolvedTokens(v.prompt)) {
          fail(`manifest: ${spec.key}@${variant} composes with an unresolved {{${token}}}`)
        }
        const variantDoubled = v.prompt.match(/\b([a-z]{3,})\s+\1\b/i)
        if (variantDoubled) {
          fail(
            `manifest: ${spec.key}@${variant} composes with a doubled word: "${variantDoubled[0]}"`,
          )
        }
        if (seedFor(spec, variant) === 0) {
          fail(`manifest: ${spec.key}@${variant} has a zero seed`)
        }
      }
      // Every declared variant must actually change the prompt, or it is a
      // silently missing variation.
      if (distinct.size !== Object.keys(spec.variants).length) {
        fail(
          `manifest: ${spec.key} declares ${Object.keys(spec.variants).length} variants but they compose to ${distinct.size} distinct prompts`,
        )
      }
    }
  } catch (err) {
    fail(`manifest: ${spec.key} failed to compose — ${(err as Error).message}`)
    continue
  }

  // Era gating: a colour that does not exist in the story yet must not be
  // reachable. This is checked on the era, since the vars carry era prompts.
  if (spec.era) {
    const allowed = paletteForEra(palette, spec.era)
    if (allowed.length === 0) fail(`manifest: ${spec.key} has an era with no available palette`)
  }

  // A class C asset must declare how it is produced.
  if (composedClass === 'C' && (spec.post ?? []).length === 0) {
    fail(`manifest: ${spec.key} is class C but declares no procedural output step`)
  }
}

// ---------------------------------------------------------------------------
// Knowledge icon coverage (§9.3)
// ---------------------------------------------------------------------------

const iconKeys = manifest.assets.filter((a) => a.template === 'icon').map((a) => a.key)
if (iconKeys.length !== 24) {
  warn(`§9.3 lists 24 knowledge cards, the manifest declares ${iconKeys.length}`)
}
for (const key of iconKeys) {
  if (!existsSync(join(OUT_DIR, 'svg', `${key}.svg`))) {
    fail(`knowledge icon ${key} has no SVG. Run: npm run art:svg`)
  }
}

// ---------------------------------------------------------------------------
// Fonts (§10.6, licences in §16.2)
// ---------------------------------------------------------------------------

const FONT_FILES = [
  'IMFellEnglish-Regular.ttf',
  'EBGaramond-Regular.ttf',
  'ReenieBeanie-Regular.ttf',
  'Caveat-Regular.ttf',
  'PatrickHand-Regular.ttf',
  'Kalam-Regular.ttf',
]
const missingFonts = FONT_FILES.filter((f) => !existsSync(join(FONT_DIR, f)))
if (missingFonts.length) {
  warn(
    `${missingFonts.length} font file(s) not in ${FONT_DIR}: ${missingFonts.join(', ')}. Text composites will use a host fallback until they are fetched.`,
  )
}

// ---------------------------------------------------------------------------
// Inventory against §10.5
// ---------------------------------------------------------------------------

/**
 * §10.5's own counts. `expected` is the number the guide states; where the
 * guide contradicts itself the authoritative table wins and the mismatch is
 * reported rather than silently absorbed.
 *
 * weather: §10.5 says 16 ("13 wind/strength + fog, squall, clearing") but
 * §5.2.1 lists 15 rows — 11 wind/strength cards plus calm, plus the three
 * neutral cards. 13 is off by one. §5.2.1 is the spec, so 15 is what we build.
 */
const INVENTORY: {
  key: string
  match: (k: string) => boolean
  expected: number | string
  note?: string
}[] = [
  { key: 'harbor backgrounds', match: (k) => k.startsWith('harbor.'), expected: 5 },
  { key: 'village maps', match: (k) => k.startsWith('village.'), expected: 4 },
  { key: 'squero interiors', match: (k) => k.startsWith('squero.'), expected: 5 },
  { key: 'other locations', match: (k) => k.startsWith('location.'), expected: 12 },
  { key: 'sea table background', match: (k) => k === 'seatable.chart', expected: 1 },
  { key: 'portraits', match: (k) => k.startsWith('portrait.'), expected: '≈30' },
  {
    key: 'weather cards',
    match: (k) => k.startsWith('weather.'),
    expected: 15,
    note: '§10.5 says 16; §5.2.1 lists 15 and is the spec',
  },
  { key: 'species cards', match: (k) => k.startsWith('species.'), expected: 14 },
  { key: 'special cards', match: (k) => k.startsWith('special.'), expected: 6 },
  { key: 'knowledge icons', match: (k) => k.startsWith('knowledge.'), expected: 24 },
  { key: 'passenger cards', match: (k) => k.startsWith('passenger.'), expected: 10 },
  { key: 'event vignettes', match: (k) => k.startsWith('vignette.'), expected: '≈45' },
  { key: 'scar close-ups', match: (k) => k.startsWith('scar.'), expected: 12 },
  { key: 'boat layers', match: (k) => k.startsWith('boat.'), expected: '≈60' },
]

const inventory: Record<string, number> = {}
for (const row of INVENTORY) {
  const count = manifest.assets.filter((a) => row.match(a.key)).length
  inventory[row.key] = count
  if (typeof row.expected === 'number' && count !== row.expected) {
    warn(`${row.key}: ${count} in the manifest, §10.5 says ${row.expected}`)
  }
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

const total = manifest.assets.length
console.log(`teresina content check  (${ART_DIR})`)
console.log(`  assets   ${total}  (${ready} ready, ${pending} pending)`)
console.log(
  `  classes  A generative ${classCounts.A ?? 0} · B composite ${classCounts.B ?? 0} · C procedural ${classCounts.C ?? 0}`,
)
console.log(
  `  palette  ${palette.colors.length} colours, ${Object.keys(palette.grading).length} era grades`,
)
console.log('  inventory vs §10.5:')
for (const [label, count] of Object.entries(inventory)) {
  console.log(`    ${label.padEnd(22)} ${count}`)
}

if (warnings.length) {
  console.log(`\n${warnings.length} warning(s):`)
  for (const w of warnings) console.log(`  ! ${w}`)
}

if (errors.length) {
  console.error(`\n${errors.length} error(s):`)
  for (const e of errors) console.error(`  x ${e}`)
  process.exitCode = 1
} else if (strict && warnings.length) {
  console.error('\n--strict: warnings treated as errors')
  process.exitCode = 1
} else {
  console.log('\nok')
}

// Referenced so the sharp dependency is exercised by the type graph and the
// pipeline is known to be installed.
void sharp
