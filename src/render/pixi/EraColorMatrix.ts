/**
 * §10.3: Era grading ColorMatrixFilter.
 * Applied live on the PixiJS world/scene layer — never on DOM UI.
 */
import { ColorMatrixFilter } from 'pixi.js'
import type { EraId } from '../../core/types.js'

interface EraGradeConfig {
  saturation: number
  tint?: number
  contrast: number
}

const ERA_GRADES: Record<EraId, EraGradeConfig> = {
  prologue: { saturation: 0.55, tint: 0xf2d8a7, contrast: 0 },
  e1: { saturation: 0.55, tint: 0xf2d8a7, contrast: 0 },
  e2: { saturation: 1.15, contrast: 0.1 },
  e3: { saturation: 0.9, tint: 0xf4c9c0, contrast: 0 },
  e4: { saturation: 0.6, tint: 0x9ba08a, contrast: 0 },
  epilogue: { saturation: 1.0, contrast: 0 },
}

export function createEraFilter(era: EraId): ColorMatrixFilter {
  const filter = new ColorMatrixFilter()
  applyEraGrade(filter, era)
  return filter
}

export function applyEraGrade(filter: ColorMatrixFilter, era: EraId): void {
  const config = ERA_GRADES[era] ?? ERA_GRADES.e1
  filter.reset()

  if (config.saturation !== 1.0) {
    // Pixi saturate(amount): 0 is normal, -1 is grayscale, 1 is double saturation
    filter.saturate(config.saturation - 1.0, true)
  }

  if (config.contrast !== 0) {
    filter.contrast(config.contrast, true)
  }

  if (config.tint !== undefined) {
    filter.tint(config.tint, true)
  }
}
