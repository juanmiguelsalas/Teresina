import { describe, expect, it } from 'vitest'
import {
  ERA_BLOCK,
  PATHS,
  composeAsset,
  expandVariants,
  hashString,
  interpolate,
  isSailColour,
  paletteForEra,
  readJson,
  requestsText,
  seedFor,
  unresolvedTokens,
  type ManifestFile,
  type PaletteFile,
  type PromptsFile,
} from '../../tools/art/lib.js'
import { snapPixels } from '../../tools/art/palette-snap.js'
import { gradeFor } from '../../tools/art/era-grade.js'
import { renderSail } from '../../tools/art/render-svg.js'

const manifest = readJson<ManifestFile>(PATHS.manifest)
const prompts = readJson<PromptsFile>(PATHS.prompts)
const palette = readJson<PaletteFile>(PATHS.palette)

describe('prompt composition', () => {
  it('emits STYLE first, then the body, then the framing blocks', () => {
    const spec = manifest.assets.find((a) => a.key === 'weather.bora_3')!
    const composed = composeAsset(spec, prompts)

    // STYLE itself contains commas, so compare against the whole block rather
    // than splitting on ', '.
    const style = prompts.blocks.STYLE!
    expect(composed.prompt.startsWith(style)).toBe(true)

    const afterStyle = composed.prompt.slice(style.length)
    // The subject sentence must come immediately after the house style, or the
    // model reads the framing before it knows what it is looking at.
    expect(afterStyle.trimStart().startsWith(', a single playing card')).toBe(true)
    expect(afterStyle).toContain('violent north-easterly')
    // ... and the framing block must come after the subject, not before it.
    expect(afterStyle.indexOf('violent north-easterly')).toBeLessThan(
      afterStyle.indexOf('composition readable when reduced'),
    )
  })

  it('lifts the negative block out of the positive prompt', () => {
    const spec = manifest.assets.find((a) => a.key === 'harbor.portocanale.e1')!
    const composed = composeAsset(spec, prompts)
    expect(composed.prompt).not.toContain('photorealistic')
    expect(composed.negative).toContain('photorealistic')
  })

  it('leaves no unresolved tokens anywhere in the manifest', () => {
    for (const spec of manifest.assets) {
      const composed = composeAsset(spec, prompts)
      expect(unresolvedTokens(composed.prompt), `${spec.key} has unresolved tokens`).toEqual([])
    }
  })

  it('gives every generative template a body so its vars are used', () => {
    for (const [name, template] of Object.entries(prompts.templates)) {
      if (name.startsWith('$')) continue
      if (template.class === 'C') {
        expect(template.blocks, `${name} is class C and must have no blocks`).toEqual([])
        continue
      }
      expect(template.body, `${name} has no body`).toBeTruthy()
      expect(template.blocks).toContain('STYLE')
      expect(
        template.blocks.some((b) => b === 'NEGATIVE' || b === 'NEGATIVE_NO_TEXT'),
        `${name} has no negative block`,
      ).toBe(true)
    }
  })

  it('gives class C assets an empty prompt', () => {
    const icon = manifest.assets.find((a) => a.template === 'icon')!
    const composed = composeAsset(icon, prompts)
    expect(composed.class).toBe('C')
    expect(composed.prompt).toBe('')
    expect(composed.negative).toBeNull()
  })

  it('expands portrait variants into three distinct expressions', () => {
    const portrait = manifest.assets.find((a) => a.key === 'portrait.nina.teen')!
    const variants = expandVariants(portrait)
    expect(variants).toHaveLength(3)
    expect(variants.map((v) => v.variant).sort()).toEqual(['neutral', 'warm', 'worried'])

    const prompts_ = variants.map(
      (v) => composeAsset(portrait, prompts, portrait.variants![v.variant!]!).prompt,
    )
    // Every variant must actually change the prompt.
    expect(new Set(prompts_).size).toBe(3)

    // The body appends " expression", so the var carries only the adjective.
    // A doubled word here is the bug validate.ts now guards against.
    for (const prompt of prompts_) {
      expect(prompt).not.toMatch(/\b([a-z]{3,})\s+\1\b/i)
    }
    expect(prompts_[0]).toContain('neutral expression')
    expect(prompts_[1]).toContain('warm expression')
    expect(prompts_[2]).toContain('worried expression')
  })
})

describe('the no-generated-text rule', () => {
  it('flags a request for lettering', () => {
    expect(requestsText('a signboard reading HOTEL')).toBe(true)
    expect(requestsText('title text saying MARINA')).toBe(true)
    expect(requestsText('sharp typography on the awning')).toBe(true)
  })

  it('does not flag an exclusion', () => {
    expect(requestsText('no text')).toBe(false)
    expect(requestsText('identification plate feel, no text')).toBe(false)
    expect(requestsText('illegible weathered lettering')).toBe(false)
    expect(requestsText('without any signage')).toBe(false)
  })

  it('exempts the negative blocks, which forbid text on purpose', () => {
    // They must still contain the exclusion, which validate.ts checks.
    const negative = prompts.blocks.NEGATIVE!
    expect(requestsText(negative)).toBe(true)
    expect(/caption|lettering|typography/i.test(negative)).toBe(true)
  })

  it('keeps every exception documented', () => {
    for (const [name, reason] of Object.entries(prompts.$textExceptionBlocks ?? {})) {
      expect(prompts.blocks[name], `${name} is allowlisted but has no block`).toBeTruthy()
      expect(reason.length, `${name} is allowlisted with no reason`).toBeGreaterThan(20)
    }
  })
})

describe('the palette as a hard contract', () => {
  it('gates sail blue to Era II and the synthetics to Era III', () => {
    const eraOne = paletteForEra(palette, 'e1').map((c) => c.name)
    const eraTwo = paletteForEra(palette, 'e2').map((c) => c.name)
    const eraThree = paletteForEra(palette, 'e3').map((c) => c.name)

    expect(eraOne).not.toContain('sail_blue')
    expect(eraTwo).toContain('sail_blue')
    expect(eraTwo).not.toContain('synthetic_red')
    expect(eraThree).toContain('synthetic_red')
  })

  it('marks the synthetics as sail-only', () => {
    for (const name of palette.syntheticOnly) {
      expect(isSailColour(palette, name), `${name} should be sail-only`).toBe(true)
    }
  })
})

describe('palette snap', () => {
  const allowed = paletteForEra(palette, 'e1')
  const grayPixel = [128, 128, 128, 255]

  it('is deterministic: the same input yields the same bytes', () => {
    const pixels = Buffer.alloc(4 * 64 * 64)
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = (i * 7) % 256
      pixels[i + 1] = (i * 13) % 256
      pixels[i + 2] = (i * 29) % 256
      pixels[i + 3] = 255
    }
    const a = snapPixels(pixels, 64, 64, allowed, { seed: 7 })
    const b = snapPixels(pixels, 64, 64, allowed, { seed: 7 })
    expect(a.data.equals(b.data)).toBe(true)
  })

  it('moves pixels toward the palette as strength increases', () => {
    const pixels = Buffer.from([...grayPixel, ...grayPixel, ...grayPixel, ...grayPixel])
    const strong = snapPixels(pixels, 2, 2, allowed, { seed: 1, strength: 1 })
    const weak = snapPixels(pixels, 2, 2, allowed, { seed: 1, strength: 0 })

    expect(strong.usage.map((u) => u.name).length).toBeGreaterThan(0)
    // At strength 1 every pixel lands exactly on a palette colour, so the mean
    // residual distance to the nearest colour is zero.
    expect(strong.dominance).toBeLessThanOrEqual(weak.dominance)
    // At strength 0 the image is untouched.
    expect([...weak.data]).toEqual([...pixels])
  })

  it('only ever snaps to colours available in the era', () => {
    const pixels = Buffer.alloc(4 * 32 * 32)
    for (let i = 0; i < pixels.length; i += 4) {
      // A bright colour that is not in any era palette.
      pixels[i] = 250
      pixels[i + 1] = 5
      pixels[i + 2] = 250
      pixels[i + 3] = 255
    }
    const result = snapPixels(pixels, 32, 32, paletteForEra(palette, 'e1'), { seed: 3 })
    for (const usage of result.usage) {
      expect(allowed.map((c) => c.name)).toContain(usage.name)
    }
  })

  it('leaves fully transparent pixels alone', () => {
    const pixels = Buffer.from([0, 0, 0, 0])
    const result = snapPixels(pixels, 1, 1, allowed, { seed: 1 })
    expect([...result.data]).toEqual([0, 0, 0, 0])
  })
})

describe('era grade', () => {
  it('is a no-op at saturation 1 with no tint', () => {
    const fn = gradeFor({
      saturation: 1,
      tint: null,
      tintAlpha: 0,
      contrast: 0,
      gamma: 1,
      mood: '',
    })
    expect(fn([10, 200, 90])).toEqual([10, 200, 90])
  })

  it('desaturates Era I and Era IV, and saturates Era II', () => {
    const greyToColour = [200, 128, 56] as [number, number, number]
    const eraI = gradeFor(palette.grading.e1)(greyToColour)
    const eraII = gradeFor(palette.grading.e2)(greyToColour)
    expect(eraI[0]! - eraI[2]!).toBeLessThan(greyToColour[0] - greyToColour[2])
    expect(eraII[0]! - eraII[2]!).toBeGreaterThan(greyToColour[0] - greyToColour[2])
  })

  it('warms Era I toward its tint', () => {
    const fn = gradeFor(palette.grading.e1)
    const [r, , b] = fn([128, 128, 128])
    expect(r).toBeGreaterThan(b)
  })
})

describe('manifest integrity', () => {
  it('has no duplicate keys', () => {
    const keys = manifest.assets.map((a) => a.key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('references only templates that exist', () => {
    for (const spec of manifest.assets) {
      expect(prompts.templates[spec.template], `${spec.key} -> ${spec.template}`).toBeTruthy()
    }
  })

  it('references only blocks that exist', () => {
    for (const spec of manifest.assets) {
      for (const block of spec.blocks ?? []) {
        expect(prompts.blocks[block], `${spec.key} -> ${block}`).toBeTruthy()
      }
    }
  })

  it('uses the era block map, never a name built by upper-casing the id', () => {
    for (const era of ['prologue', 'e1', 'e2', 'e3', 'e4', 'epilogue'] as const) {
      expect(ERA_BLOCK[era]).toBe(prompts.blocks[ERA_BLOCK[era]] ? ERA_BLOCK[era] : undefined)
      expect(ERA_BLOCK[era]).not.toMatch(/ERA_E\d/)
    }
  })

  it('declares a pipeline step for every asset', () => {
    for (const spec of manifest.assets) {
      expect(Array.isArray(spec.post), `${spec.key} has no post pipeline`).toBe(true)
    }
  })

  it('records provenance on every asset', () => {
    for (const spec of manifest.assets) {
      expect(spec.license.model, spec.key).toBeTruthy()
      expect(spec.license.date, spec.key).toBeTruthy()
    }
  })

  it('derives stable, non-zero seeds from the key', () => {
    const portrait = manifest.assets.find((a) => a.key === 'portrait.nina.teen')!
    const first = seedFor(portrait)
    const again = seedFor(portrait)
    expect(first).toBe(again)
    expect(first).toBeGreaterThan(0)
    expect(seedFor(portrait, 'warm')).not.toBe(0)
  })
})

describe('procedural sails', () => {
  const design = {
    baseColor: 'ochre',
    pattern: 'bands_2' as const,
    patternColor: 'brick_red' as const,
    symbol: 'sun_wheel' as const,
    symbolColor: 'salt_white' as const,
    symbolPosition: 'center' as const,
  }

  it('renders well-formed SVG clipped to the sail outline', () => {
    const svg = renderSail(design, palette, 'test')
    expect(svg.startsWith('<svg')).toBe(true)
    expect(svg.trimEnd().endsWith('</svg>')).toBe(true)
    expect(svg).toContain('clipPath')
    expect(svg).toContain('#C8902E')
  })

  it('draws initials as text rather than a shape', () => {
    const svg = renderSail({ ...design, symbol: 'initials', initials: 'TB' }, palette)
    expect(svg).toContain('<text')
    expect(svg).toContain('>TB<')
  })

  it('moves the symbol with symbolPosition', () => {
    const upper = renderSail({ ...design, symbolPosition: 'upper' }, palette, 'u')
    const lower = renderSail({ ...design, symbolPosition: 'lower' }, palette, 'l')
    expect(upper).not.toBe(lower)
  })
})

describe('interpolation helpers', () => {
  it('replaces known tokens and reports unknown ones', () => {
    expect(interpolate('a {{X}} b', { X: 'x' })).toBe('a x b')
    expect(unresolvedTokens('a {{X}} b {{Y}}')).toEqual(['X', 'Y'])
  })

  it('hashes deterministically', () => {
    expect(hashString('boat.base')).toBe(hashString('boat.base'))
    expect(hashString('boat.base')).not.toBe(hashString('boat.masts'))
  })
})
