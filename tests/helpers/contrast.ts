/**
 * WCAG 2.x contrast helpers over the design tokens of tailwind.config.js.
 */
import tailwindConfig from '../../tailwind.config.js'

export const MIN_TEXT_CONTRAST = 4.5
export const MIN_UI_CONTRAST = 3

const HEX_RADIX = 16
const CHANNEL_MAX = 255
const LINEAR_THRESHOLD = 0.03928
const LUMA_R = 0.2126
const LUMA_G = 0.7152
const LUMA_B = 0.0722

const colors = tailwindConfig.theme.extend.colors as Record<string, string>

/** Token hex by name, e.g. token('outline') → '#75625c'. */
export function token(name: string): string {
  const hex = colors[name]
  if (!hex) {
    throw new Error(`Unknown colour token: ${name}`)
  }

  return hex
}

function luminance(hex: string): number {
  const channel = (start: number): number => {
    const c = parseInt(hex.slice(start, start + 2), HEX_RADIX) / CHANNEL_MAX
    return c <= LINEAR_THRESHOLD ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }

  return LUMA_R * channel(1) + LUMA_G * channel(3) + LUMA_B * channel(5)
}

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]

  return (hi + 0.05) / (lo + 0.05)
}
