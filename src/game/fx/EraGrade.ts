/**
 * The era grade, live.
 *
 * §10.3 gives each era a saturation, a tint, a contrast and a mood. The
 * offline pipeline (`tools/art/era-grade.ts`) bakes those numbers into the
 * exported plates; the palette file says the running game is supposed to apply
 * the same grade as a PixiJS ColorMatrixFilter on the world layer, "never over
 * the UI". That never happened — the `data-era` attribute was set on the shell
 * and no rule read it.
 *
 * This is that filter. The matrix is built by hand rather than through
 * `saturate()`/`contrast()` so the live numbers match the baked ones: the
 * saturation is about Rec. 601 luma, the contrast is about mid grey, and the
 * tint is a lerp toward the era's colour. Gamma is the one term a colour
 * matrix cannot express, and the only era that uses it (e3, at 0.95) loses a
 * shadow lift that no one will miss.
 */

import { ColorMatrixFilter, Texture, type Renderer } from 'pixi.js'
import type { EraId } from '../../core/types.js'

export interface EraGradeSpec {
  saturation: number
  tint: string | null
  tintAlpha: number
  contrast: number
  gamma: number
}

export const ERA_GRADES: Record<EraId, EraGradeSpec> = {
  prologue: { saturation: 0.55, tint: '#F2D8A7', tintAlpha: 0.12, contrast: 0, gamma: 1 },
  e1: { saturation: 0.55, tint: '#F2D8A7', tintAlpha: 0.12, contrast: 0, gamma: 1 },
  e2: { saturation: 1.15, tint: null, tintAlpha: 0, contrast: 0.1, gamma: 1 },
  e3: { saturation: 0.9, tint: '#F4C9C0', tintAlpha: 0.1, contrast: 0, gamma: 0.95 },
  e4: { saturation: 0.6, tint: '#9BA08A', tintAlpha: 0.15, contrast: 0, gamma: 1 },
  epilogue: { saturation: 1, tint: null, tintAlpha: 0, contrast: 0, gamma: 1 },
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ]
}

/**
 * Build the 5×4 matrix for an era's grade.
 *
 * The filter's shader works on unpremultiplied colour in the 0–1 range with
 * 128/255 as mid grey, so every constant here is normalised.
 */
export function gradeMatrix(grade: EraGradeSpec): number[] {
  const sat = grade.saturation
  const luma = [0.299, 0.587, 0.114]

  // Saturation about luma: out = luma + (c - luma) * sat.
  const satRows: number[][] = []
  for (let row = 0; row < 3; row++) {
    const coefficients = [0, 0, 0]
    for (let channel = 0; channel < 3; channel++) {
      coefficients[channel] = luma[channel]! * (1 - sat) + (row === channel ? sat : 0)
    }
    satRows.push(coefficients)
  }

  const contrastScale = 1 + grade.contrast
  const midGrey = 128 / 255
  const contrastOffset = midGrey * (1 - contrastScale)

  const alpha = grade.tintAlpha
  const tint = grade.tint ? hexToRgb(grade.tint) : [0, 0, 0]

  const matrix: number[] = []
  for (let row = 0; row < 3; row++) {
    for (let channel = 0; channel < 3; channel++) {
      matrix.push(satRows[row]![channel]! * contrastScale * (1 - alpha))
    }
    matrix.push(0)
    matrix.push(contrastOffset * (1 - alpha) + tint[row]! * alpha)
  }
  matrix.push(0, 0, 0, 1, 0)

  return matrix
}

/** A filter that grades the world the way its era's plates were baked. */
export function createEraFilter(era: EraId): ColorMatrixFilter {
  const grade = ERA_GRADES[era] ?? ERA_GRADES.e1
  const filter = new ColorMatrixFilter()
  filter.matrix = gradeMatrix(grade) as never
  return filter
}

const LUT_SIZE = 16
const LUT_TEXTURE_WIDTH = LUT_SIZE * LUT_SIZE // 256
const LUT_TEXTURE_HEIGHT = LUT_SIZE // 16

/**
 * Bake a grade into the bytes of a 3D LUT.
 *
 * The LUT is 16 slices of 16×16 laid out side by side in a 256×16 image. It
 * carries colour only: every texel is opaque, because a canvas upload
 * premultiplies, and a transparent LUT samples black — the whole frame goes
 * black with it.
 */
export function buildEraLUTData(grade: EraGradeSpec): Uint8ClampedArray {
  const matrix = gradeMatrix(grade)
  const data = new Uint8ClampedArray(LUT_TEXTURE_WIDTH * LUT_TEXTURE_HEIGHT * 4)

  for (let z = 0; z < LUT_SIZE; z++) {
    for (let y = 0; y < LUT_SIZE; y++) {
      for (let x = 0; x < LUT_SIZE; x++) {
        const r = x / (LUT_SIZE - 1)
        const g = y / (LUT_SIZE - 1)
        const b = z / (LUT_SIZE - 1)

        const m = matrix
        const outR = (m[0] ?? 0) * r + (m[1] ?? 0) * g + (m[2] ?? 0) * b + (m[4] ?? 0)
        const outG = (m[5] ?? 0) * r + (m[6] ?? 0) * g + (m[7] ?? 0) * b + (m[9] ?? 0)
        const outB = (m[10] ?? 0) * r + (m[11] ?? 0) * g + (m[12] ?? 0) * b + (m[14] ?? 0)

        const px = z * LUT_SIZE + x
        const py = y
        const idx = (py * LUT_TEXTURE_WIDTH + px) * 4

        data[idx] = Math.round(clamp(outR, 0, 1) * 255)
        data[idx + 1] = Math.round(clamp(outG, 0, 1) * 255)
        data[idx + 2] = Math.round(clamp(outB, 0, 1) * 255)
        data[idx + 3] = 255
      }
    }
  }

  return data
}

/**
 * Generate a 3D LUT texture from an EraGradeSpec for GPU color grading.
 * The LUT is laid out as 16 slices of 16x16, side by side in a 256x16 texture.
 */
export function generateEraLUT(renderer: Renderer, grade: EraGradeSpec): Texture {
  const canvas = document.createElement('canvas')
  canvas.width = LUT_TEXTURE_WIDTH
  canvas.height = LUT_TEXTURE_HEIGHT
  const ctx = canvas.getContext('2d')!
  const imageData = ctx.createImageData(LUT_TEXTURE_WIDTH, LUT_TEXTURE_HEIGHT)
  imageData.data.set(buildEraLUTData(grade))
  ctx.putImageData(imageData, 0, 0)
  const texture = Texture.from(canvas)
  texture.source.scaleMode = 'linear'
  return texture
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

/**
 * Pre-generates LUTs for all eras.
 */
export function generateAllEraLUTs(renderer: Renderer): Map<EraId, Texture> {
  const luts = new Map<EraId, Texture>()
  for (const [era, grade] of Object.entries(ERA_GRADES)) {
    luts.set(era as EraId, generateEraLUT(renderer, grade))
  }
  return luts
}
