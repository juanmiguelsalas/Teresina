/**
 * Easing curves for the beat sequencer.
 *
 * Pure functions, no Pixi import: the sequencer is unit-testable in Node and
 * the curves are shared by the DOM-free beat scripts and the Pixi scenes.
 */

export type EaseName =
  | 'linear'
  | 'sineIn'
  | 'sineOut'
  | 'sineInOut'
  | 'quadOut'
  | 'cubicOut'
  | 'cubicInOut'
  | 'quintOut'
  | 'backOut'
  | 'elasticOut'
  | 'bounceOut'

export interface EaseWithParams {
  backOut: (overshoot: number) => (t: number) => number
  elasticOut: (amplitude: number) => (t: number) => number
}

export const Easings: Record<EaseName, (t: number) => number> = {
  linear: (t) => t,
  sineIn: (t) => 1 - Math.cos((t * Math.PI) / 2),
  sineOut: (t) => Math.sin((t * Math.PI) / 2),
  sineInOut: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  quadOut: (t) => 1 - (1 - t) * (1 - t),
  cubicOut: (t) => 1 - Math.pow(1 - t, 3),
  cubicInOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  quintOut: (t) => 1 - Math.pow(1 - t, 5),
  backOut: (t) => {
    const c1 = 1.70158
    const c3 = c1 + 1
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
  },
  elasticOut: (t) => {
    if (t === 0 || t === 1) return t
    const c4 = (2 * Math.PI) / 3
    return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1
  },
  bounceOut: (t) => {
    const n1 = 7.5625
    const d1 = 2.75
    if (t < 1 / d1) return n1 * t * t
    if (t < 2 / d1) {
      const u = t - 1.5 / d1
      return n1 * u * u + 0.75
    }
    if (t < 2.5 / d1) {
      const u = t - 2.25 / d1
      return n1 * u * u + 0.9375
    }
    const u = t - 2.625 / d1
    return n1 * u * u + 0.984375
  },
}

/** Parameterized easing functions. */
export const EaseParams: EaseWithParams = {
  backOut: (overshoot: number) => (t: number) => {
    if (t === 0 || t === 1) return t
    const c1 = overshoot
    const c3 = c1 + 1
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
  },
  elasticOut: (amplitude: number) => (t: number) => {
    if (t === 0 || t === 1) return t
    const c4 = (2 * Math.PI) / 3
    return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) * amplitude + 1
  },
}

export function ease(name: EaseName | undefined, t: number): number {
  const clamped = t < 0 ? 0 : t > 1 ? 1 : t
  if (!name) return clamped
  return Easings[name](clamped)
}

export function easeWithParams(name: keyof EaseWithParams, param: number, t: number): number {
  const clamped = t < 0 ? 0 : t > 1 ? 1 : t
  return EaseParams[name](param)(clamped)
}

/** Frame-rate independent exponential approach toward a target. */
export function approach(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt))
}

/** Clamp helper shared by the scenes. */
export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value
}

/** Linear interpolation. */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

/** Remap a value from one range to another, clamped to the output range. */
export function remap(
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number,
): number {
  if (inMax === inMin) return outMin
  const t = clamp((value - inMin) / (inMax - inMin), 0, 1)
  return outMin + (outMax - outMin) * t
}

/** Smooth 0→1→0 pulse across a normalised progress value. */
export function pulse(t: number): number {
  const clamped = clamp(t, 0, 1)
  return Math.sin(clamped * Math.PI)
}
