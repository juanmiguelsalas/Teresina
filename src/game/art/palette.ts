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

// --- The light of the painted world ---------------------------------------

/** Direct sun, low in the sky: morning and the run down to evening. */
export const SUN_LOW = 0xffd9a0
/** Direct sun near noon: hardly tinted at all. */
export const SUN_HIGH = 0xfff3d8
/** The cool blue the open sky throws into every shadow. */
export const AMBIENT = 0x9db8cc
/** The core of a shadow: cool, never black. */
export const SHADOW = 0x36465c
/** The haze the distance dissolves into, warm when the sun is low. */
export const HAZE_WARM = 0xecd6ac
/** The haze of the middle of the day: pale, cool, wet. */
export const HAZE_COOL = 0xc9dae1

/** Sunlight broken on water. */
export const GLINT = 0xfff1cf

/** Lens flare ghost colours (chromatic aberration from the glass). */
export const GHOST_WARM = 0xffd8a8
export const GHOST_COOL = 0xa8d8ff
export const GHOST_GREEN = 0xd8ffa8
export const GHOST_MAGENTA = 0xffa8d8

// --- The sea, painted wet ---------------------------------------------------

/** The far water, where the sky lies on it. */
export const SEA_MIRROR = 0xa9c9d5
/** The green-blue of the shallow lagoon. */
export const SEA_TURQUOISE = 0x4e8a96
/** The channel colour, deep and green. */
export const SEA_TEAL = 0x27505e
/** The near water, almost ink under the quay wall. */
export const SEA_INK = 0x16323e

// --- Clouds -----------------------------------------------------------------

export const CLOUD_LIT = 0xfdf6ea
export const CLOUD_SHADE = 0xaebdd0
export const CLOUD_BODY = 0xe6e4e0
