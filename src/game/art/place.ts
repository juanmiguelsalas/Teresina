/**
 * The contract every place in the game obeys.
 *
 * A place is the drawn world of one screen: the port canal, the open sea, the
 * market, the boatyard. It is vector art — lines and washes, animated — and
 * it knows nothing about game rules.
 */

import type { Container } from 'pixi.js'

export interface Place {
  /** The drawing. */
  readonly container: Container

  /** The stage changed size. */
  resize(width: number, height: number): void

  /** Advance the animation. */
  update(dtMs: number): void

  /**
   * The light of the day, 0 at first light and 1 at the end of the day.
   * A place redraws its washes and its shadows for the hour.
   */
  setDaylight(t: number): void

  /**
   * The weather, 0 clear and 1 a full storm.
   * The place darkens its washes and roughens its water.
   */
  setWeather(atmosphere: number): void
}
