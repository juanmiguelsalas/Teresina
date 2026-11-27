import type { ColorToken, EraId } from './types'

export const colors: ColorToken[] = [
  {
    name: 'ochre',
    hex: '#C8902E',
    use: ['sails', 'ui-accent'],
    minEra: 'prologue',
  },
  {
    name: 'brick_red',
    hex: '#9E3B26',
    use: ['sails', 'warning', 'debt'],
    minEra: 'prologue',
  },
  {
    name: 'pitch_black',
    hex: '#1E1B18',
    use: ['hull', 'text', 'deep-shadows'],
    minEra: 'prologue',
  },
  {
    name: 'salt_white',
    hex: '#EFE8DA',
    use: ['paper', 'ui-background', 'foam'],
    minEra: 'prologue',
  },
  {
    name: 'adriatic_blue',
    hex: '#3E6E86',
    use: ['sea', 'calm-states', 'docks'],
    minEra: 'prologue',
  },
  {
    name: 'sail_blue',
    hex: '#2F5D7C',
    use: ['sails', 'deep-water'],
    minEra: 'e2',
  },
  {
    name: 'sand',
    hex: '#D9C49A',
    use: ['beach', 'secondary-ui', 'quay'],
    minEra: 'prologue',
  },
  {
    name: 'warm_wood',
    hex: '#8A5A34',
    use: ['traditional-repairs', 'quay-wood'],
    minEra: 'prologue',
  },
  {
    name: 'filler_grey',
    hex: '#8C8C88',
    use: ['quick-repairs', 'concrete', 'modern-docks'],
    minEra: 'prologue',
  },
  {
    name: 'synthetic_red',
    hex: '#D2362A',
    use: ['synthetic-sails', 'alerts'],
    minEra: 'e3',
  },
  {
    name: 'synthetic_orange',
    hex: '#E07A22',
    use: ['synthetic-sails', 'warning'],
    minEra: 'e3',
  },
  {
    name: 'synthetic_green',
    hex: '#3F7F4A',
    use: ['synthetic-sails', 'clams', 'biomass'],
    minEra: 'e3',
  },
  {
    name: 'sea_abyss',
    hex: '#1B2F3D',
    use: ['deep-sea', 'night-water'],
    minEra: 'prologue',
  },
  {
    name: 'sea_deep',
    hex: '#22394A',
    use: ['deep-water', 'offshore'],
    minEra: 'prologue',
  },
  {
    name: 'sea',
    hex: '#35566A',
    use: ['sea', 'coastal'],
    minEra: 'prologue',
  },
  {
    name: 'sea_light',
    hex: '#6F97A5',
    use: ['shallow-water', 'under-keel'],
    minEra: 'prologue',
  },
  {
    name: 'foam',
    hex: '#E6EFEC',
    use: ['wave-crests', 'highlights'],
    minEra: 'prologue',
  },
  {
    name: 'sky_pale',
    hex: '#D9E2E0',
    use: ['sky', 'daylight'],
    minEra: 'prologue',
  },
  {
    name: 'sky_warm',
    hex: '#E0C79C',
    use: ['sunset', 'dawn'],
    minEra: 'prologue',
  },
  {
    name: 'stone',
    hex: '#A79D8D',
    use: ['stone-quay', 'buildings'],
    minEra: 'prologue',
  },
  {
    name: 'stone_deep',
    hex: '#776F62',
    use: ['deep-stone', 'shadows'],
    minEra: 'prologue',
  },
  {
    name: 'timber',
    hex: '#8A6B45',
    use: ['timber', 'boat-structure'],
    minEra: 'prologue',
  },
  {
    name: 'verdigris',
    hex: '#4E7F74',
    use: ['copper-verdigris', 'clams', 'moss'],
    minEra: 'prologue',
  },
  {
    name: 'rust',
    hex: '#8A5433',
    use: ['rust', 'iron', 'engine-parts'],
    minEra: 'e2',
  },
  {
    name: 'iron',
    hex: '#53524E',
    use: ['iron', 'engine', 'railings'],
    minEra: 'e2',
  },
  {
    name: 'lamp_gold',
    hex: '#FFD79A',
    use: ['lamp-glow', 'ui-highlight'],
    minEra: 'prologue',
  },
  {
    name: 'cream_warm',
    hex: '#F4F0E2',
    use: ['warm-cream', 'paper-variant'],
    minEra: 'prologue',
  },
]

export const colorByName = (name: string): string | undefined =>
  colors.find((c) => c.name === name)?.hex

export const eraColors = (era: EraId) => {
  const allowed = colors.filter(
    (c) =>
      !c.minEra ||
      ['prologue', 'e1', 'e2', 'e3', 'e4', 'epilogue'].indexOf(c.minEra!) <=
        ['prologue', 'e1', 'e2', 'e3', 'e4', 'epilogue'].indexOf(era),
  )
  return allowed
}
