/**
 * Shared helpers for the art pipeline.
 *
 * The tools in this directory are the offline half of §13.1: they turn
 * content/art/*.json into (a) final prompts and (b) processed image files.
 * They never touch game state and they are never imported by src/.
 */
import { readFileSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
export const ART_DIR = resolve(REPO_ROOT, 'content', 'art')
export const OUT_DIR = resolve(REPO_ROOT, 'assets', 'generated')
export const FONT_DIR = resolve(REPO_ROOT, 'assets', 'fonts')

export const PATHS = {
  palette: resolve(ART_DIR, 'palette.json'),
  prompts: resolve(ART_DIR, 'prompts.json'),
  manifest: resolve(ART_DIR, 'manifest.json'),
} as const

export function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T
}

export function repoPath(...parts: string[]): string {
  return resolve(REPO_ROOT, ...parts)
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type EraId = 'prologue' | 'e1' | 'e2' | 'e3' | 'e4' | 'epilogue'

export type AssetClass = 'A' | 'B' | 'C'
export type PostStep = 'palette_snap' | 'era_grade' | 'text_composite' | 'svg'

/** Block keys that are allowed to mention lettering. Documented in prompts.json. */
export const TEXT_EXCEPTION_BLOCKS = ['EXCEPTION_LEGIBLE_TEXT'] as const

/**
 * Era ids are `e1`..`e4`, but the guide names the eras in Roman numerals
 * (I Vela, II Motore, III Hotel, IV Vongolara), and so are the prompt blocks.
 * Building the name by upper-casing the id produces ERA_E1, which does not
 * exist. Always go through this map.
 */
export const ERA_BLOCK: Record<EraId, string> = {
  prologue: 'ERA_PROLOGUE',
  e1: 'ERA_I',
  e2: 'ERA_II',
  e3: 'ERA_III',
  e4: 'ERA_IV',
  epilogue: 'ERA_EPILOGUE',
}

export interface TemplateSpec {
  $comment?: string
  class: AssetClass
  canvas: [number, number]
  /**
   * The subject sentence, containing {{TOKEN}} placeholders. Emitted directly
   * after STYLE and before the framing blocks. This is where the asset's actual
   * content lives: `blocks` carry house style and framing, `body` carries what
   * is depicted, and `vars` fill the body.
   */
  body?: string
  blocks: string[]
  vars: Record<string, string>
  /** Appended after interpolation, verbatim. Also subject to the text rule. */
  tail?: string
}

export interface AssetLicense {
  model: string
  promptHash: string
  date: string
  reviewer: string
}

export interface AssetSpec {
  key: string
  template: string
  /** Explicit seed; when absent it is derived from the key so it can never desync. */
  seed?: number
  era?: EraId
  /** Extra blocks appended after the template's own. */
  blocks?: string[]
  /** Variable overrides merged over the template's defaults. */
  vars?: Record<string, string>
  refs?: string[]
  post: PostStep[]
  /** Per-variant var overrides, emitted as `key@variant` files. */
  variants?: Record<string, Record<string, string>>
  license: AssetLicense
  /** 'pending' entries are declared but have no file yet; validate allows them. */
  status: 'ready' | 'pending'
  $note?: string
}

export interface PromptsFile {
  version: number
  blocks: Record<string, string>
  $textExceptionBlocks: Record<string, string>
  templates: Record<string, TemplateSpec>
}

export interface ManifestFile {
  version: number
  $comment: string
  assets: AssetSpec[]
}

export interface PaletteColor {
  name: string
  hex: string
  use: string
  minEra: EraId
}

export interface EraGrade {
  saturation: number
  tint: string | null
  tintAlpha: number
  contrast: number
  gamma: number
  mood: string
}

export interface PaletteFile {
  version: number
  colors: PaletteColor[]
  eraOrder: EraId[]
  syntheticOnly: string[]
  grading: Record<EraId, EraGrade>
  fonts: Record<string, string>
}

// ---------------------------------------------------------------------------
// Prompt composition
// ---------------------------------------------------------------------------

/**
 * Words that mean "the image model should draw characters". Forbidden in any
 * generative block or variable except the documented exceptions. Mirrors the
 * ESLint rule teresina/no-generated-text.
 */
export const TEXT_WORDS =
  /\b(text|lettering|captions?|typography|readable words?|sharp type|words|label|labels|inscription|signage|signboard|subtitle|title text)\b/i

/**
 * "no text", "without lettering", "illegible weathered lettering" are
 * exclusions, not requests. Strip the negated forms before testing, so the
 * rule catches an asset asking for lettering without firing on every block
 * that carefully forbids it.
 */
const NEGATED_TEXT =
  /\b(?:no|without|not|never|illegible|unreadable)\s+(?:\w+\s+){0,3}?(?:text|lettering|captions?|typography|readable|words?|labels?|inscription|signage|signboard)\b/gi

/** True when a prompt fragment actually asks a model to draw characters. */
export function requestsText(fragment: string): boolean {
  return TEXT_WORDS.test(fragment.replace(NEGATED_TEXT, ' '))
}

/**
 * Interpolate {{TOKEN}} placeholders. Unknown tokens are left in place and
 * reported rather than silently blanked — a missing var is a content bug.
 */
export function interpolate(text: string, vars: Record<string, string>): string {
  return text.replace(/\{\{([A-Z0-9_]+)\}\}/g, (match, token: string) => {
    const value = vars[token]
    return value === undefined ? match : value
  })
}

export function unresolvedTokens(text: string): string[] {
  return [...text.matchAll(/\{\{([A-Z0-9_]+)\}\}/g)].map((m) => m[1]!)
}

export interface ComposedPrompt {
  key: string
  prompt: string
  seed: number
  negative: string | null
  class: AssetClass
  canvas: [number, number]
  post: PostStep[]
  era?: EraId
  refs: string[]
  variants?: Record<string, Record<string, string>>
}

/** FNV-1a. Deterministic across runs and platforms, unlike Math.random. */
export function hashString(input: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

export function seedFor(spec: AssetSpec, variantName?: string): number {
  if (spec.seed !== undefined) return spec.seed
  return hashString(variantName ? `${spec.key}@${variantName}` : spec.key)
}

/**
 * Build the final prompt for one asset (or one of its variants).
 * Blocks resolve in order; the negative block is lifted out so image APIs
 * can pass it in their own parameter.
 */
export function composeAsset(
  spec: AssetSpec,
  templates: PromptsFile,
  overrides: Record<string, string> = {},
): ComposedPrompt {
  const template = templates.templates[spec.template]
  if (!template) {
    throw new Error(`Asset "${spec.key}" references unknown template "${spec.template}"`)
  }

  const vars: Record<string, string> = { ...template.vars, ...spec.vars, ...overrides }
  const blockNames = [...template.blocks, ...(spec.blocks ?? [])]

  const positive: string[] = []
  let negative: string | null = null
  let styleEmitted = false

  for (const name of blockNames) {
    if (name === 'NEGATIVE' || name === 'NEGATIVE_NO_TEXT') {
      negative = templates.blocks[name] ?? null
      continue
    }
    const blockBody = templates.blocks[name]
    if (blockBody === undefined) {
      throw new Error(`Asset "${spec.key}" references unknown block "${name}"`)
    }
    positive.push(blockBody.trim())

    // The subject sentence goes straight after the house style, before any
    // framing block, so the model reads "painted illustration, <what it is>,
    // how it is framed" rather than "painted illustration, how it is framed,
    // ... and then, much later, what it is".
    if (!styleEmitted && template.body) {
      positive.push(interpolate(template.body, vars).trim())
      styleEmitted = true
    }
  }

  if (template.body && !styleEmitted) positive.unshift(interpolate(template.body, vars).trim())
  if (template.tail) positive.push(interpolate(template.tail, vars).trim())

  const composed = interpolate(positive.join(', '), vars)

  return {
    key: spec.key,
    prompt: composed,
    seed: seedFor(spec, undefined),
    negative: negative ? interpolate(negative, vars) : null,
    class: template.class,
    canvas: template.canvas,
    post: spec.post,
    era: spec.era,
    refs: spec.refs ?? [],
    variants: spec.variants,
  }
}

/** Every (key, variant) pair an asset expands to. */
export function expandVariants(spec: AssetSpec): { key: string; variant?: string }[] {
  if (!spec.variants) return [{ key: spec.key }]
  return Object.keys(spec.variants)
    .sort()
    .map((variant) => ({ key: `${spec.key}@${variant}`, variant }))
}

export function fileFor(key: string, ext = 'png'): string {
  return `${key.replace(/[^\w.@-]/g, '_')}.${ext}`
}

export function ensureDir(path: string): void {
  if (!existsSync(path)) mkdirSync(path, { recursive: true })
}

// ---------------------------------------------------------------------------
// Palette helpers
// ---------------------------------------------------------------------------

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ]
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)))
  return (
    '#' +
    [r, g, b]
      .map((v) => clamp(v).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  )
}

/**
 * Colours available in a given era. §10.2 gates sail_blue to Era II+ and the
 * three synthetics to Era III+, and the synthetics may only ever appear on
 * sails — see syntheticSailOnly().
 */
export function paletteForEra(palette: PaletteFile, era?: EraId): PaletteColor[] {
  if (!era) return palette.colors
  const index = palette.eraOrder.indexOf(era)
  return palette.colors.filter((c) => palette.eraOrder.indexOf(c.minEra) <= index)
}

export function isSailColour(palette: PaletteFile, name: string): boolean {
  const color = palette.colors.find((c) => c.name === name)
  if (!color) return false
  return /sail/i.test(color.use)
}
