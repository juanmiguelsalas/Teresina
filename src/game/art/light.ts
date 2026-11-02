/**
 * The light of the world.
 *
 * One sun, one hour, one weather: everything else follows. The light model
 * turns the daylight block into a sun position and four colours — the tint of
 * direct light, the cool fill shadows receive, the haze distance dissolves
 * into, and how strong all of it is. Places ask it for their tones instead of
 * mixing colours by hand, so a wall, a hull and a stone are all lit by the
 * same sun.
 */

import { clamp } from '../runtime/Easing.js'
import { AMBIENT, HAZE_COOL, HAZE_WARM, SHADOW, SUN_HIGH, SUN_LOW } from './palette.js'
import { mixColour } from './ink.js'

export interface Light {
  /** The sun across the stage, 0 at the left edge and 1 at the right. */
  sunX: number
  /** The sun's height, 0 at the horizon and 1 at the top of its arc. */
  sunY: number
  /** 0 in the dark, 1 under a clear noon. */
  strength: number
  /** The tint of direct light at this hour. */
  sun: number
  /** The colour shadows are filled with. */
  ambient: number
  /** The colour distance dissolves toward. */
  haze: number
  /** How strongly the haze washes far things, 0 to 1. */
  hazeStrength: number
  /** True when the sun is down. */
  night: boolean
}

/** Where the sun rises into the frame, as a fraction of the width. */
const SUN_ARC_LEFT = 0.08
/** How far across the frame the sun travels over the day. */
const SUN_ARC_SPAN = 0.84

/** The hour at which the light is fully up, and at which it is fully gone. */
const FULL_LIGHT_RISE = 0.28
const FULL_LIGHT_SET = 0.76

/** Where the sun sits for a given hour of the daylight block. */
export function sunPosition(daylight: number): { x: number; y: number } {
  const t = clamp(daylight, 0, 1)
  return { x: SUN_ARC_LEFT + t * SUN_ARC_SPAN, y: Math.sin(t * Math.PI) }
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

/** The light of the hour, dimmed by the weather. */
export function lightFor(daylight: number, weather = 0): Light {
  const t = clamp(daylight, 0, 1)
  const { x, y } = sunPosition(t)

  const risen = smoothstep(0, FULL_LIGHT_RISE, t)
  const setting = 1 - smoothstep(FULL_LIGHT_SET, 1, t)
  const strength = risen * setting * (1 - clamp(weather, 0, 1) * 0.55)
  const night = t < 0.16 || t > 0.86

  return {
    sunX: x,
    sunY: y,
    strength,
    sun: mixColour(SUN_LOW, SUN_HIGH, strength),
    ambient: mixColour(SHADOW, AMBIENT, strength),
    haze: mixColour(HAZE_WARM, HAZE_COOL, strength),
    hazeStrength: clamp(0.32 + weather * 0.34, 0, 0.72),
    night,
  }
}

/**
 * A surface turned toward the sun.
 *
 * The amount is how much of the surface faces the light: 1 for a wall the
 * sun is on, 0.15 for one that only catches the spill.
 */
export function lit(light: Light, base: number, amount = 1): number {
  return mixColour(base, light.sun, 0.42 * amount * light.strength)
}

/** A surface turned away from the sun, filled with the sky's cool light. */
export function shaded(light: Light, base: number, amount = 1): number {
  const cooled = mixColour(base, light.ambient, 0.34 * amount)
  return mixColour(cooled, SHADOW, (1 - light.strength) * 0.34 * amount)
}

/** A thing at a distance, washed out toward the haze. */
export function hazed(light: Light, base: number, distance: number): number {
  return mixColour(base, light.haze, clamp(distance, 0, 1) * light.hazeStrength)
}
