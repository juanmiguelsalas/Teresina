/**
 * §10.2: The closed 12-colour palette for PixiJS rendering.
 * All graphics and meshes must draw only from these colors.
 */
import type { SailColorName } from '../../core/types.js'

export const PALETTE = {
  ochre: 0xc8902e,
  brick_red: 0x9e3b26,
  pitch_black: 0x1e1b18,
  salt_white: 0xefe8da,
  adriatic_blue: 0x3e6e86,
  sail_blue: 0x2f5d7c,
  sand: 0xd9c49a,
  warm_wood: 0x8a5a34,
  filler_grey: 0x8c8c88,
  synthetic_red: 0xd2362a,
  synthetic_orange: 0xe07a22,
  synthetic_green: 0x3f7f4a,
} as const

export type PaletteColorKey = keyof typeof PALETTE

export function getPaletteColor(name: SailColorName | string): number {
  if (name in PALETTE) {
    return PALETTE[name as PaletteColorKey]
  }
  return PALETTE.ochre
}

export function getPaletteHex(name: SailColorName | string): string {
  const num = getPaletteColor(name)
  return '#' + num.toString(16).padStart(6, '0')
}
