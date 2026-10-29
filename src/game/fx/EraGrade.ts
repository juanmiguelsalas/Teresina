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

import { ColorMatrixFilter } from 'pixi.js'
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
