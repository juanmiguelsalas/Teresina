/**
 * The palette of the game.
 *
 * Every picture in the game is drawn now, in vectors, so these are the only
 * colours there are. They are the colours of an ink-and-wash print: a warm
 * brown-black for the lines, a paper cream for the light, and a small number
 * of tints laid over it — the ochre of a lantern, the verdigris of a copper
 * roof, the terracotta of a roof tile, the green-black of the lagoon.
 *
 * The plates that used to be rasters were printed in exactly these hues, so
 * the drawn world and the remembered world belong together.
 */

/** The line colour. Nothing is pure black; this is a printer's brown-black. */
export const INK = 0x241b14
/** A softer line, for the things that are further away. */
export const INK_MID = 0x4c3c2d
/** The faintest line, for the things that are barely there. */
export const INK_SOFT = 0x6d5a45

/** The paper the world is printed on. */
export const PAPER = 0xe8dcc3
export const PAPER_DEEP = 0xd6c5a3
export const PAPER_SHADE = 0xbfae8c

/** Lantern light and the ochre of a weathered hull. */
export const OCHRE = 0xc0893c
export const OCHRE_DEEP = 0x8f6224
export const LAMP = 0xffc978

/** Roof tiles and the red of a painted door. */
export const TERRA = 0xa9542f
export const TERRA_DEEP = 0x7a3a20

/** Copper gone green, and the weeds in the canal. */
export const VERDIGRIS = 0x4e7f74
export const VERDIGRIS_DEEP = 0x2f5a52
export const MOSS = 0x6f7a45

/** The lagoon, from the deep channel to the shallow edge. */
export const SEA_ABYSS = 0x1b2f3d
export const SEA_DEEP = 0x22394a
export const SEA = 0x35566a
export const SEA_MID = 0x477084
export const SEA_LIGHT = 0x6f97a5
export const FOAM = 0xe6efec

/** The sky and the light in it. */
export const SKY_PALE = 0xd9e2e0
export const SKY_COLD = 0x8fa8b8
export const SKY_WARM = 0xe0c79c

/** Stone: the quay, the campanile, the church. */
export const STONE = 0xa79d8d
export const STONE_DEEP = 0x776f62
export const STONE_SHADE = 0x574f44

/** Timber: the masts, the slipway, the crates. */
export const TIMBER = 0x8a6b45
export const TIMBER_DEEP = 0x5d472c
export const TIMBER_LIGHT = 0xa98a62

/** Canvas. */
export const CANVAS = 0xe4d6b8
export const CANVAS_SHADE = 0xc3ae8a

/** Rust, iron, and the iron of an engine. */
export const IRON = 0x53524e
export const RUST = 0x8a5433

/** The colours of the people. */
export const SKIN = 0xc79a72
export const CLOTH_RED = 0x9c4a38
export const CLOTH_BLUE = 0x3f5c74
export const CLOTH_GREY = 0x6b6862
export const CLOTH_OCHRE = 0xb08a45

/**
 * The wash of an era.
 *
 * The eras are forty years apart and the light changes with them: the
 * sail-era is warm and gold, the engine-era is greyer and harder, the
 * hotel-era is bright and polished, the dredger-era is cold and industrial.
 * The scenes apply these as a tint over the whole picture.
 */
export interface EraWash {
  tint: number
  alpha: number
  contrast: number
}

export const ERA_WASHES: Record<string, EraWash> = {
  e1: { tint: 0xffd9a0, alpha: 0.1, contrast: 1 },
  e2: { tint: 0xd8d4c4, alpha: 0.08, contrast: 1.04 },
  e3: { tint: 0xfff0d0, alpha: 0.12, contrast: 1.08 },
  e4: { tint: 0xc4d4dc, alpha: 0.14, contrast: 1.12 },
}
