/**
 * Era palettes for the paper diorama.
 *
 * Each era tints the 3D set (ambient, water, land, hull, accent, warning).
 * Relocated here from the retired isometric renderer so cartapesta owns its
 * own tokens.
 */

export type EraId = 'prologue' | 'e1' | 'e2' | 'e3' | 'e4' | 'epilogue'

export interface EraPalette {
  id: EraId
  label: string
  startYear: number
  ambient: string
  ambientMid: string
  water: string
  land: string
  hull: string
  accent: string
  warning: string
  mood: string
}

export const eraPalettes: EraPalette[] = [
  {
    id: 'prologue',
    label: 'Prologue - The Delivery',
    startYear: 1947,
    ambient: '#F2D8A7',
    ambientMid: '#8F6224',
    water: '#22394A',
    land: '#D9C49A',
    hull: '#8A5A34',
    accent: '#C8902E',
    warning: '#9E3B26',
    mood: 'Warm sepia dawn',
  },
  {
    id: 'e1',
    label: 'Era I - Senza Motore',
    startYear: 1948,
    ambient: '#F2D8A7',
    ambientMid: '#8F6224',
    water: '#35566A',
    land: '#D9C49A',
    hull: '#8A5A34',
    accent: '#C8902E',
    warning: '#9E3B26',
    mood: 'Warm sepia',
  },
  {
    id: 'e2',
    label: 'Era II - Motore',
    startYear: 1959,
    ambient: '#F4C9C0',
    ambientMid: '#776F62',
    water: '#2F5D7C',
    land: '#A79D8D',
    hull: '#2F5D7C',
    accent: '#3E6E86',
    warning: '#D2362A',
    mood: 'Saturated postcard',
  },
  {
    id: 'e3',
    label: 'Era III - Hotel',
    startYear: 1972,
    ambient: '#F4C9C0',
    ambientMid: '#A79D8D',
    water: '#3F7F4A',
    land: '#D9C49A',
    hull: '#4E7F74',
    accent: '#E07A22',
    warning: '#D2362A',
    mood: 'Pastel hotel, lifted shadows',
  },
  {
    id: 'e4',
    label: 'Era IV - Vongolara',
    startYear: 1983,
    ambient: '#9BA08A',
    ambientMid: '#776F62',
    water: '#1B2F3D',
    land: '#8C8C88',
    hull: '#53524E',
    accent: '#4E7F74',
    warning: '#8C8C88',
    mood: 'Murky, tired',
  },
  {
    id: 'epilogue',
    label: 'Epilogue',
    startYear: 1990,
    ambient: '#FFFFFF',
    ambientMid: '#3E6E86',
    water: '#3E6E86',
    land: '#EFE8DA',
    hull: '#EFE8DA',
    accent: '#4E7F74',
    warning: '#9E3B26',
    mood: 'Clean workshop light',
  },
]

export const eraPalette = (era: EraId): EraPalette =>
  eraPalettes.find((p) => p.id === era) ?? eraPalettes[1]!
