/**
 * The stop-motion clock.
 *
 * Everything in the Cartapesta world is sampled on a 12 fps grid: a pose is
 * held for `1/12 s` and then snapped to the next one. Nothing interpolates.
 * The renderer still runs at display refresh; only the *world* is quantized.
 */

export const CARTAPESTA_FPS = 12

/** Quantize elapsed seconds to the nearest stop-motion frame. */
export function steppedTime(elapsedSeconds: number, fps: number = CARTAPESTA_FPS): number {
  if (elapsedSeconds <= 0) return 0

  return Math.floor(elapsedSeconds * fps) / fps
}

/** Which stop-motion frame a given elapsed time falls on. */
export function frameIndex(elapsedSeconds: number, fps: number = CARTAPESTA_FPS): number {
  return Math.floor(elapsedSeconds * fps)
}

export interface GateWeave {
  x: number
  y: number
  roll: number
}

/** Deterministic hash in [0,1) so the weave is reproducible, not random. */
function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453

  return x - Math.floor(x)
}

/**
 * Projector-gate wobble: a sub-pixel offset re-rolled every stop-motion frame.
 * This is the single cheapest cue that sells "this was filmed by hand".
 */
export function gateWeave(step: number): GateWeave {
  return {
    x: (hash(step) * 2 - 1) * 0.006,
    y: (hash(step + 91) * 2 - 1) * 0.006,
    roll: (hash(step + 17) * 2 - 1) * 0.002,
  }
}
