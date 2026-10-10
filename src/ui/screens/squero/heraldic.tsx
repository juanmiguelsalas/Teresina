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
    id: 'blue',
    name: 'Blu Adriatico',
    desc: 'Indaco e azzurrite minerale',
    swatch: 'bg-tertiary',
    fill: 'fill-tertiary',
    sailColor: 'adriatic_blue',
  },
]

export const HERALDIC_EMBLEMS = [
  { id: HeraldicEmblem.Sun, name: 'Ruota Solare Scarpa', origin: 'Pellestrina & Bellaria (1948)' },
  { id: HeraldicEmblem.Star, name: 'Stella dei Sette Mari', origin: 'Tradizione Chioggiotta' },
  { id: HeraldicEmblem.Anchor, name: 'Croce e Ancora', origin: 'Voto dei Marinai' },
  { id: HeraldicEmblem.Stripes, name: 'Frange Geometriche', origin: 'Riconoscimento a Distanza' },
  { id: HeraldicEmblem.Oculus, name: 'Occhio Apotropaico', origin: 'Antica Protezione della Prua' },
  { id: HeraldicEmblem.Fish, name: 'Sgombro Adriatico', origin: 'Compagnia del Pesce Azzurro' },
  { id: HeraldicEmblem.Moon, name: 'Mezzaluna di Levante', origin: 'Rotte Notturne di Pesca' },
  { id: HeraldicEmblem.Heart, name: 'Cuore Votivo', origin: 'Madonna della Navicella' },
  {
    id: HeraldicEmblem.Pentacle,
    name: 'Pentacolo Nautico',
    origin: 'Stella Guida dei Maestri d’Ascia',
  },
  { id: HeraldicEmblem.Initials, name: 'Monogramma di Bordo', origin: 'Sigla Dinastica Armatore' },
] as const

export interface HeraldicPatternOption {
  id: SailPattern
  name: string
  desc: string
}

export const HERALDIC_PATTERNS: readonly HeraldicPatternOption[] = [
  { id: 'bands_2', name: 'Fascia Doppia', desc: 'Fascia centrale di contrasto' },
  { id: 'bands_3', name: 'Fascia Tripla', desc: 'Tre bande orizzontali adriatiche' },
  { id: 'diagonal', name: 'Taglio Diagonale', desc: 'Divisione obliqua dal picco al piede' },
  { id: 'quarters', name: 'Inquartato', desc: 'Quattro quarti a scacchiera' },
  { id: 'vertical_split', name: 'Spaccato Verticale', desc: 'Partito in due ferzi verticali' },
  { id: 'border', name: 'Bordura Perimetrale', desc: 'Cornice marcata a protezione dei bordi' },
  { id: 'none', name: 'Tinta Unita', desc: 'Paño de lona sin geometría añadida' },
]

export interface HistoricalPreset {
  id: string
  name: string
  family: string
  baseColor: string
  pattern: SailPattern
  patternColor: string
  symbol: HeraldicEmblem
  symbolColor: string
  symbolPosition: 'upper' | 'center' | 'lower'
  desc: string
}

export const HISTORICAL_PRESETS: readonly HistoricalPreset[] = [
  {
    id: 'scarpa',
    name: 'Linaje Scarpa',
    family: 'Scarpa di Pellestrina',
    baseColor: 'ochre',
    pattern: 'bands_2',
    patternColor: 'terracotta',
    symbol: HeraldicEmblem.Sun,
    symbolColor: 'pitch',
    symbolPosition: 'center',
    desc: 'La librea ancestral del Teresina: ocra con faja de almagre y sol dorado.',
  },
  {
    id: 'tiozzo',
    name: 'Stella di Chioggia',
    family: 'Tiozzo "Bragadin"',
    baseColor: 'terracotta',
    pattern: 'diagonal',
    patternColor: 'lime',
    symbol: HeraldicEmblem.Star,
    symbolColor: 'pitch',
    symbolPosition: 'upper',
    desc: 'Contraste vivo para avistamiento en niebla cerrada frente al Po.',
  },
  {
    id: 'boscolo',
    name: 'Occhio del Porto',
    family: 'Boscolo "Anzoletti"',
    baseColor: 'pitch',
    pattern: 'quarters',
    patternColor: 'ochre',
    symbol: HeraldicEmblem.Oculus,
    symbolColor: 'lime',
    symbolPosition: 'center',
    desc: 'Inquartato de pez negra y ocra con ojo apotropaico protector.',
  },
  {
    id: 'vianello',
    name: 'Madonna della Navicella',
    family: 'Vianello di Sottomarina',
    baseColor: 'lime',
    pattern: 'vertical_split',
    patternColor: 'blue',
    symbol: HeraldicEmblem.Anchor,
    symbolColor: 'terracotta',
    symbolPosition: 'center',
    desc: 'Blanco calce y azul profundo con ancla de promesa marinera.',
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
    return 'fill-primary-container'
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
    return 'stroke-primary-container'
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
  if (color === 'adriatic_blue') {
    return 'Blu Adriatico'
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
  if (symbol === 'oculus') {
    return 'Occhio Apotropaico'
  }
  if (symbol === 'fish') {
    return 'Sgombro Adriatico'
  }
  if (symbol === 'moon') {
    return 'Mezzaluna di Levante'
  }
  if (symbol === 'heart') {
    return 'Cuore Votivo'
  }
  if (symbol === 'pentacle') {
    return 'Pentacolo Nautico'
  }
  if (symbol === 'initials') {
    return 'Monogramma di Bordo'
  }

  return 'Ruota Solare Scarpa'
}
