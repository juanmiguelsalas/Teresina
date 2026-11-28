/**
 * Cartapesta palette.
 *
 * The paper diorama is lit by the same lagoon palette the rest of the game
 * already uses (ochre, brick red, pitch black, salt white, adriatic blue), so
 * the 3D set and the DOM paper UI never drift apart. Each era tints the set
 * through `eraPalettes`, exactly like the old isometric renderer.
 */

import { eraPalettes } from '../ui-isometric/tokens/eraPalettes.js'
import type { EraId } from '../ui-isometric/tokens/types.js'

export interface PaperPalette {
  ambient: string
  ambientMid: string
  water: string
  land: string
  hull: string
  accent: string
  warning: string
  paper: string
  ink: string
}

const PAPER = '#EFE8DA'
const INK = '#1E1B18'

export function paletteForEra(era: EraId): PaperPalette {
  const found = eraPalettes.find((entry) => entry.id === era)
  const base = found ?? eraPalettes[0]!

  return {
    ambient: base.ambient,
    ambientMid: base.ambientMid,
    water: base.water,
    land: base.land,
    hull: base.hull,
    accent: base.accent,
    warning: base.warning,
    paper: PAPER,
    ink: INK,
  }
}
