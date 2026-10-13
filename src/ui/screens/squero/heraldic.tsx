/**
 * Heraldic sail visual tokens and conversions.
 * Translates game domain sail models to presentation tokens.
 */

import type { EraId, SailColorName, SailPattern, SailSymbol } from '../../../core/types.js'
import { eraMultiplier } from '../../../core/squero.js'

export enum HeraldicEmblem {
  Sun = 'scarpa-sun',
  Star = 'star',
  Anchor = 'anchor',
  Stripes = 'stripes',
  Oculus = 'oculus',
  Fish = 'fish',
  Moon = 'moon',
  Heart = 'heart',
  Pentacle = 'pentacle',
  Initials = 'initials',
}

export interface HeraldicColorOption {
  id: string
  swatch: string
  fill: string
  sailColor: SailColorName
}

/**
 * Pigments and emblems are geometry and token classes only — the words that
 * name them live in `sailEditor.palette`/`emblems`/`patterns`/`presets`, keyed
 * by the ids below, so the studio and the blueprint chip read in the active
 * language instead of the module's Italian.
 */
export const HERALDIC_PALETTE: readonly HeraldicColorOption[] = [
  { id: 'ochre', swatch: 'bg-ochre', fill: 'fill-ochre', sailColor: 'ochre' },
  {
    id: 'terracotta',
    swatch: 'bg-brick_red',
    fill: 'fill-brick_red',
    sailColor: 'brick_red',
  },
  {
    id: 'pitch',
    swatch: 'bg-on-surface',
    fill: 'fill-on-surface',
    sailColor: 'pitch_black',
  },
  {
    id: 'lime',
    swatch: 'bg-surface-container-lowest',
    fill: 'fill-surface-container-lowest',
    sailColor: 'salt_white',
  },
  { id: 'blue', swatch: 'bg-tertiary', fill: 'fill-tertiary', sailColor: 'adriatic_blue' },
]

export const HERALDIC_EMBLEMS = [
  { id: HeraldicEmblem.Sun },
  { id: HeraldicEmblem.Star },
  { id: HeraldicEmblem.Anchor },
  { id: HeraldicEmblem.Stripes },
  { id: HeraldicEmblem.Oculus },
  { id: HeraldicEmblem.Fish },
  { id: HeraldicEmblem.Moon },
  { id: HeraldicEmblem.Heart },
  { id: HeraldicEmblem.Pentacle },
  { id: HeraldicEmblem.Initials },
] as const

export interface HeraldicPatternOption {
  id: SailPattern
}

export const HERALDIC_PATTERNS: readonly HeraldicPatternOption[] = [
  { id: 'bands_2' },
  { id: 'bands_3' },
  { id: 'diagonal' },
  { id: 'quarters' },
  { id: 'vertical_split' },
  { id: 'border' },
  { id: 'none' },
]

export interface HistoricalPreset {
  id: string
  baseColor: string
  pattern: SailPattern
  patternColor: string
  symbol: HeraldicEmblem
  symbolColor: string
  symbolPosition: 'upper' | 'center' | 'lower'
}

export const HISTORICAL_PRESETS: readonly HistoricalPreset[] = [
  {
    id: 'scarpa',
    baseColor: 'ochre',
    pattern: 'bands_2',
    patternColor: 'terracotta',
    symbol: HeraldicEmblem.Sun,
    symbolColor: 'pitch',
    symbolPosition: 'center',
  },
  {
    id: 'tiozzo',
    baseColor: 'terracotta',
    pattern: 'diagonal',
    patternColor: 'lime',
    symbol: HeraldicEmblem.Star,
    symbolColor: 'pitch',
    symbolPosition: 'upper',
  },
  {
    id: 'boscolo',
    baseColor: 'pitch',
    pattern: 'quarters',
    patternColor: 'ochre',
    symbol: HeraldicEmblem.Oculus,
    symbolColor: 'lime',
    symbolPosition: 'center',
  },
  {
    id: 'vianello',
    baseColor: 'lime',
    pattern: 'vertical_split',
    patternColor: 'blue',
    symbol: HeraldicEmblem.Anchor,
    symbolColor: 'terracotta',
    symbolPosition: 'center',
  },
]

export const BASE_REPAINT_COINS = 8

export function calcRepaintCost(era: EraId): number {
  return Math.round(BASE_REPAINT_COINS * eraMultiplier(era))
}

export function toSailColor(id: string): SailColorName {
  if (id === 'terracotta') {
    return 'brick_red'
  }
  if (id === 'pitch') {
    return 'pitch_black'
  }
  if (id === 'lime') {
    return 'salt_white'
  }
  if (id === 'blue') {
    return 'adriatic_blue'
  }

  return 'ochre'
}

export function fromSailColor(color: SailColorName): string {
  if (color === 'brick_red') {
    return 'terracotta'
  }
  if (color === 'pitch_black') {
    return 'pitch'
  }
  if (color === 'salt_white') {
    return 'lime'
  }
  if (color === 'adriatic_blue') {
    return 'blue'
  }

  return 'ochre'
}

export function sailColorFillClass(color: SailColorName): string {
  if (color === 'brick_red') {
    return 'fill-brick_red'
  }
  if (color === 'pitch_black') {
    return 'fill-on-surface'
  }
  if (color === 'salt_white') {
    return 'fill-surface-container-lowest'
  }
  if (color === 'adriatic_blue') {
    return 'fill-tertiary'
  }

  return 'fill-ochre'
}

export function sailColorStrokeClass(color: SailColorName): string {
  if (color === 'brick_red') {
    return 'stroke-brick_red'
  }
  if (color === 'pitch_black') {
    return 'stroke-on-surface'
  }
  if (color === 'salt_white') {
    return 'stroke-surface-container-lowest'
  }
  if (color === 'adriatic_blue') {
    return 'stroke-tertiary'
  }

  return 'stroke-ochre'
}

export function toSailSymbol(emblem: HeraldicEmblem): SailSymbol {
  if (emblem === HeraldicEmblem.Star) {
    return 'star'
  }
  if (emblem === HeraldicEmblem.Anchor) {
    return 'anchor'
  }
  if (emblem === HeraldicEmblem.Stripes) {
    return 'cross'
  }
  if (emblem === HeraldicEmblem.Oculus) {
    return 'oculus'
  }
  if (emblem === HeraldicEmblem.Fish) {
    return 'fish'
  }
  if (emblem === HeraldicEmblem.Moon) {
    return 'moon'
  }
  if (emblem === HeraldicEmblem.Heart) {
    return 'heart'
  }
  if (emblem === HeraldicEmblem.Pentacle) {
    return 'pentacle'
  }
  if (emblem === HeraldicEmblem.Initials) {
    return 'initials'
  }

  return 'sun_wheel'
}

export function fromSailSymbol(symbol: SailSymbol): HeraldicEmblem {
  if (symbol === 'star') {
    return HeraldicEmblem.Star
  }
  if (symbol === 'anchor') {
    return HeraldicEmblem.Anchor
  }
  if (symbol === 'cross') {
    return HeraldicEmblem.Stripes
  }
  if (symbol === 'oculus') {
    return HeraldicEmblem.Oculus
  }
  if (symbol === 'fish') {
    return HeraldicEmblem.Fish
  }
  if (symbol === 'moon') {
    return HeraldicEmblem.Moon
  }
  if (symbol === 'heart') {
    return HeraldicEmblem.Heart
  }
  if (symbol === 'pentacle') {
    return HeraldicEmblem.Pentacle
  }
  if (symbol === 'initials') {
    return HeraldicEmblem.Initials
  }

  return HeraldicEmblem.Sun
}
