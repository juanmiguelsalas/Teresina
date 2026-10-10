/**
 * Heraldic sail visual tokens and conversions.
 * Translates game domain sail models to presentation tokens.
 */

import type { SailColorName, SailSymbol } from '../../../core/types.js'

export enum HeraldicEmblem {
  Sun = 'scarpa-sun',
  Star = 'star',
  Anchor = 'anchor',
  Stripes = 'stripes',
}

export interface HeraldicColorOption {
  id: string
  name: string
  desc: string
  swatch: string
  fill: string
  sailColor: SailColorName
}

export const HERALDIC_PALETTE: readonly HeraldicColorOption[] = [
  {
    id: 'ochre',
    name: 'Ocra Naturale',
    desc: 'Terre della Romagna',
    swatch: 'bg-ochre',
    fill: 'fill-ochre',
    sailColor: 'ochre',
  },
  {
    id: 'terracotta',
    name: 'Rosso Terracotta',
    desc: 'Biacca e cocciopesto',
    swatch: 'bg-primary-container',
    fill: 'fill-primary-container',
    sailColor: 'brick_red',
  },
  {
    id: 'pitch',
    name: 'Nero Pece',
    desc: 'Pece d’Istria cotta',
    swatch: 'bg-on-surface',
    fill: 'fill-on-surface',
    sailColor: 'pitch_black',
  },
  {
    id: 'lime',
    name: 'Bianco Calce',
    desc: 'Calce spenta di laguna',
    swatch: 'bg-surface-container-lowest',
    fill: 'fill-surface-container-lowest',
    sailColor: 'salt_white',
  },
  {
    id: 'wood',
    name: 'Bruno Corteccia',
    desc: 'Scorza di pino marino',
    swatch: 'bg-on-surface-variant',
    fill: 'fill-on-surface-variant',
    sailColor: 'ochre',
  },
]

export const HERALDIC_EMBLEMS = [
  { id: HeraldicEmblem.Sun, name: 'Ruota Solare Scarpa', origin: 'Pellestrina & Bellaria (1948)' },
  { id: HeraldicEmblem.Star, name: 'Stella dei Sette Mari', origin: 'Tradizione Chioggiotta' },
  { id: HeraldicEmblem.Anchor, name: 'Croce e Ancora', origin: 'Voto dei Marinai' },
  { id: HeraldicEmblem.Stripes, name: 'Frange Geometriche', origin: 'Riconoscimento a Distanza' },
] as const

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

  return 'ochre'
}

export function sailColorFillClass(color: SailColorName): string {
  if (color === 'brick_red') {
    return 'fill-primary-container'
  }
  if (color === 'pitch_black') {
    return 'fill-on-surface'
  }
  if (color === 'salt_white') {
    return 'fill-surface-container-lowest'
  }

  return 'fill-ochre'
}

export function sailColorLabel(color: SailColorName): string {
  if (color === 'brick_red') {
    return 'Rosso Terracotta'
  }
  if (color === 'pitch_black') {
    return 'Nero Pece'
  }
  if (color === 'salt_white') {
    return 'Bianco Calce'
  }

  return 'Ocra Naturale'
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

  return HeraldicEmblem.Sun
}

export function sailSymbolLabel(symbol: SailSymbol): string {
  if (symbol === 'star') {
    return 'Stella dei Sette Mari'
  }
  if (symbol === 'anchor') {
    return 'Croce e Ancora'
  }
  if (symbol === 'cross') {
    return 'Frange Geometriche'
  }

  return 'Ruota Solare Scarpa'
}
