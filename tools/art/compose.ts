/**
 * Composes the final prompt for every asset in the manifest.
 *
 *   npx tsx tools/art/compose.ts            # report only
 *   npx tsx tools/art/compose.ts --write    # also emit the resolved prompt file
 *
 * This is the step a human reads before any image is generated. Unresolved
 * {{TOKENS}} and text-rendering violations are reported as errors, because both
 * mean a content bug that would otherwise be discovered as a bad image.
 */
import { writeFileSync } from 'node:fs'
import {
  PATHS,
  OUT_DIR,
  composeAsset,
  ensureDir,
  expandVariants,
  interpolate,
  readJson,
  unresolvedTokens,
  TEXT_EXCEPTION_BLOCKS,
  requestsText,
  type ManifestFile,
  type PromptsFile,
} from './lib.js'

const manifest = readJson<ManifestFile>(PATHS.manifest)
const prompts = readJson<PromptsFile>(PATHS.prompts)

const allowedTextBlocks = new Set<string>([
  ...TEXT_EXCEPTION_BLOCKS,
  ...Object.keys(prompts.$textExceptionBlocks ?? {}),
])

const errors: string[] = []
const resolved: Record<string, unknown> = {}
let composed = 0

for (const spec of manifest.assets) {
  let entry: ReturnType<typeof composeAsset>
  try {
    entry = composeAsset(spec, prompts)
  } catch (err) {
    errors.push(`${spec.key}: ${(err as Error).message}`)
    continue
  }

  // Class C never reaches a model, so its blocks are not prompt text.
  const isGenerative = entry.class !== 'C'

  if (isGenerative) {
    for (const token of unresolvedTokens(entry.prompt)) {
      errors.push(`${spec.key}: unresolved {{${token}}} in prompt`)
    }

    for (const blockName of [
      ...(prompts.templates[spec.template]?.blocks ?? []),
      ...(spec.blocks ?? []),
    ]) {
      if (allowedTextBlocks.has(blockName)) continue
      const body = prompts.blocks[blockName]
      if (!body) continue
      // The NEGATIVE blocks mention text precisely in order to forbid it, so
      // they are exempt here. They get the inverse check below instead.
      if (blockName === 'NEGATIVE' || blockName === 'NEGATIVE_NO_TEXT') {
        if (!/caption|lettering|typography/i.test(body)) {
          errors.push(`${spec.key}: block "${blockName}" no longer excludes text`)
        }
        continue
      }
      if (requestsText(body)) {
        errors.push(
          `${spec.key}: block "${blockName}" asks for text. Add it to $textExceptionBlocks with a reason, or render the text in text-composite.ts.`,
        )
      }
    }

    for (const [name, value] of Object.entries({
      ...prompts.templates[spec.template]?.vars,
      ...spec.vars,
    })) {
      if (value && requestsText(value)) {
        errors.push(`${spec.key}: var "${name}" asks for text: "${value.slice(0, 60)}…"`)
      }
    }

    if (
      prompts.templates[spec.template]?.tail &&
      requestsText(prompts.templates[spec.template]!.tail!)
    ) {
      errors.push(`${spec.key}: template tail asks for text`)
    }
  }

  const variants: Record<string, unknown> = {}
  for (const { key, variant } of expandVariants(spec)) {
    const v = variant ? composeAsset(spec, prompts, spec.variants?.[variant] ?? {}) : entry
    variants[key] = { prompt: v.prompt, negative: v.negative, seed: v.seed }
    composed++
  }

  resolved[spec.key] = {
    class: entry.class,
    era: entry.era ?? null,
    canvas: entry.canvas,
    post: entry.post,
    refs: entry.refs,
    status: spec.status,
    negative: entry.negative,
    prompt: entry.prompt,
    variants: Object.keys(variants).length > 1 ? variants : undefined,
  }
}

console.log(`composed ${composed} prompt(s) from ${manifest.assets.length} assets`)

if (errors.length) {
  console.error(`\n${errors.length} problem(s):`)
  for (const e of errors) console.error(`  - ${e}`)
  process.exitCode = 1
} else {
  console.log('no unresolved tokens, no text-rendering violations')
}

if (process.argv.includes('--write')) {
  ensureDir(OUT_DIR)
  const out = `${OUT_DIR}/prompts.resolved.json`
  writeFileSync(out, JSON.stringify(resolved, null, 2) + '\n', 'utf8')
  console.log(`wrote ${out}`)

  // A copy-paste batch sheet, one asset per line, for driving the image model.
  const lines: string[] = []
  for (const [key, value] of Object.entries(resolved)) {
    const v = value as {
      prompt: string
      negative: string | null
      variants?: Record<string, unknown>
    }
    if (v.variants) {
      for (const [variantKey, variantValue] of Object.entries(v.variants)) {
        const vv = variantValue as { prompt: string; negative: string | null }
        lines.push(`${variantKey}\t${vv.prompt}\t${vv.negative ?? ''}`)
      }
    } else {
      lines.push(`${key}\t${v.prompt}\t${v.negative ?? ''}`)
    }
  }
  const batch = `${OUT_DIR}/prompts.batch.tsv`
  writeFileSync(batch, lines.join('\n') + '\n', 'utf8')
  console.log(`wrote ${batch}`)
}

export { interpolate }
