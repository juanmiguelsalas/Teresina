/**
 * Every texture the game layer can ask for, by key.
 *
 * There is only one kind now: `fx.*`, small procedural textures generated at
 * runtime (foam, spray, rain, displacement maps). Nothing is fetched for
 * these; they are drawn with Graphics and baked once.
 *
 * The places themselves — the port canal, the open sea, the market, the
 * boatyard, the village — are vector art, drawn live by `src/game/art/**`.
 * There is no bitmap behind the animation and no plate waiting underneath it.
 */

export const PROCEDURAL_KEYS = [
  'fx.bubble',
  'fx.foam',
  'fx.spray',
  'fx.splash',
  'fx.spark',
  'fx.dust',
  'fx.ember',
  'fx.rain',
  'fx.snow',
  'fx.lightning',
  'fx.fog',
  'fx.wave',
  'fx.displace.water',
  'fx.displace.storm',
  'fx.gull',
  'fx.crate',
  'fx.lamp',
  'fx.ripple',
] as const

export type ProceduralKey = (typeof PROCEDURAL_KEYS)[number]

export type TextureKey = ProceduralKey

export const ALL_TEXTURE_KEYS: TextureKey[] = [...PROCEDURAL_KEYS]
