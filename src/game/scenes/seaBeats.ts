/**
 * The beat scripts for the sea.
 *
 * A beat is a short piece of choreography: the net swings out, the water
 * drains, the crates arc into the hold. The scripts live here, apart from the
 * scene, because they are the part of the sea that can be checked without a
 * screen — they talk to a `SeaStage` interface, and a test can hand them a
 * fake one and watch what the boat was asked to do.
 *
 * Two rules hold:
 *   - the simulation never waits on a beat;
 *   - a beat never touches game state, only the stage.
 */

import type { Beat } from '../runtime/Sequencer.js'
import type { EaseName } from '../runtime/Easing.js'
import type { SailTrim, Wind } from '../../core/types.js'

/** What a beat is allowed to do to the sea. */
export interface SeaStage {
  /** How far along the route the boat is, 0 at the port and 1 at the ground. */
  getChartPosition(): number
  /** Where the boat should be, according to the view model. */
  getChartTarget(): number
  setChartPosition(ratio: number): void

  /** Send the trawl out, 0 to 1. */
  setNetOut(t: number): void
  /** Put one crate in the hold. */
  addCrate(): void
  /** Throw spray off the bow. */
  spawnSpray(count: number): void

  setSwell(swell: number): void
  setWind(wind: Wind): void
  setTension(tension: number): void
  setSailTrim(trim: SailTrim): void

  /** How big the sea is running, 0 to 1. */
  setSeaState(atmosphere: number): void
  /** Strike the lightning. */
  strikeLightning(): void
  /** Shake the camera. */
  shake(amount: number): void
  /** Slow the whole scene down, for the duration of a storm. */
  setTimeScale(scale: number): void
  /** Sink the boat. */
  sink(): void
  /** Move the sun or moon along its arc. */
  setDaylight(progress: number): void
}

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t
}

/** The boat runs out to the fishing ground. */
export function travelOutBeat(blocks: number, wind: Wind): Beat<SeaStage> {
  const duration = Math.min(2600, 700 + blocks * 260)
  return {
    id: 'travel.out',
    group: 'travel',
    steps: [
      {
        kind: 'call',
        apply: (stage) => {
          stage.setWind(wind)
          stage.setSwell(wind.strength)
        },
      },
      {
        kind: 'animate',
        duration,
        ease: 'cubicInOut' as EaseName,
        apply: (t, stage) => {
          const from = stage.getChartPosition()
          const to = stage.getChartTarget()
          stage.setChartPosition(lerp(from, to, t))
        },
      },
      {
        kind: 'call',
        apply: (stage) => {
          stage.shake(Math.min(4, blocks * 1.5))
        },
      },
    ],
  }
}

/** The boat runs home. */
export function travelBackBeat(blocks: number, wind: Wind): Beat<SeaStage> {
  const duration = Math.min(2600, 700 + blocks * 260)
  return {
    id: 'travel.back',
    group: 'travel',
    steps: [
      {
        kind: 'call',
        apply: (stage) => {
          stage.setWind(wind)
          stage.setSwell(wind.strength)
        },
      },
      {
        kind: 'animate',
        duration,
        ease: 'cubicInOut' as EaseName,
        apply: (t, stage) => {
          const from = stage.getChartPosition()
          const to = stage.getChartTarget()
          stage.setChartPosition(lerp(from, to, t))
        },
      },
      {
        kind: 'call',
        apply: (stage) => {
          stage.shake(Math.min(4, blocks * 1.5))
        },
      },
    ],
  }
}

/**
 * The net goes out, comes back, and what it brings goes into the hold.
 *
 * The order matters: the net has to be in the water before anything comes up,
 * and the crates only appear once the net is back aboard.
 */
export function haulBeat(crates: number): Beat<SeaStage> {
  const count = Math.max(1, crates)
  let sprayed = 0
  return {
    id: 'haul',
    group: 'haul',
    steps: [
      {
        kind: 'animate',
        duration: 820,
        ease: 'cubicOut' as EaseName,
        apply: (t, stage) => stage.setNetOut(t),
      },
      {
        kind: 'hold',
        duration: 420,
      },
      {
        kind: 'call',
        apply: (stage) => stage.spawnSpray(count * 5),
      },
      {
        kind: 'animate',
        duration: 760,
        ease: 'cubicInOut' as EaseName,
        apply: (t, stage) => {
          stage.setNetOut(1 - t)
          // The bag sheds water the whole way in, not once at the end.
          while (sprayed < 3 && t >= (sprayed + 1) / 4) {
            sprayed += 1
            stage.spawnSpray(Math.max(2, Math.round(count / 2)))
          }
        },
      },
      {
        kind: 'animate',
        duration: 160,
        easeType: 'elasticOut',
        easeParam: 1.2,
        apply: (t, stage) => stage.setNetOut(1 - t),
      },
      {
        kind: 'call',
        apply: (stage) => {
          for (let i = 0; i < count; i++) stage.addCrate()
        },
      },
      {
        kind: 'hold',
        duration: 180,
      },
    ],
  }
}

/** The sieve is shaken and the catch pours into the hold. */
export function sieveBeat(sacks: number): Beat<SeaStage> {
  const count = Math.max(1, sacks)
  return {
    id: 'sieve',
    group: 'haul',
    steps: [
      {
        kind: 'animate',
        duration: 520,
        ease: 'backOut' as EaseName,
        apply: (t, stage) => stage.setNetOut(t * 0.6),
      },
      {
        kind: 'call',
        apply: (stage) => stage.spawnSpray(count * 3),
      },
      {
        kind: 'animate',
        duration: 620,
        ease: 'cubicInOut' as EaseName,
        apply: (t, stage) => stage.setNetOut(0.6 * (1 - t)),
      },
      {
        kind: 'call',
        apply: (stage) => {
          for (let i = 0; i < count; i++) stage.addCrate()
        },
      },
    ],
  }
}

/**
 * A storm.
 *
 * The scene slows down while the weather is on it, the camera is kicked, and
 * the lightning comes and goes. It is the only beat that changes the clock,
 * and it always gives the clock back.
 */
export function stormBeat(damage: number, wind: Wind): Beat<SeaStage> {
  const heavy = damage >= 24
  return {
    id: 'storm',
    group: 'storm',
    steps: [
      {
        kind: 'call',
        apply: (stage) => {
          stage.setWind(wind)
          stage.setSwell(Math.max(2, wind.strength))
          stage.setSeaState(1)
          stage.setTimeScale(0.55)
        },
      },
      {
        kind: 'animate',
        duration: 900,
        ease: 'sineInOut' as EaseName,
        apply: (t, stage) => {
          // Use perlin-style noise via sine combination for trauma² shake
          const trauma = heavy ? 8 : 5
          const shake = trauma * t * t * (0.5 + 0.5 * Math.sin(t * 8 * Math.PI))
          stage.shake(shake)
        },
      },
      {
        kind: 'call',
        apply: (stage) => stage.strikeLightning(),
      },
      {
        kind: 'hold',
        duration: 260,
      },
      {
        kind: 'call',
        apply: (stage) => stage.strikeLightning(),
      },
      {
        kind: 'animate',
        duration: 1200,
        ease: 'cubicOut' as EaseName,
        apply: (t, stage) => {
          stage.setTimeScale(lerp(0.55, 1, t))
          const trauma = heavy ? 6 : 3.5
          // Trauma² decay
          const shake = trauma * (1 - t) * (1 - t)
          stage.shake(shake)
        },
      },
    ],
  }
}

/** The boat is lost. */
export function sinkBeat(): Beat<SeaStage> {
  return {
    id: 'sunk',
    group: 'storm',
    steps: [
      {
        kind: 'call',
        apply: (stage) => {
          stage.shake(10)
          stage.setTimeScale(0.4)
        },
      },
      {
        kind: 'animate',
        duration: 1400,
        ease: 'sineIn' as EaseName,
        apply: (t, stage) => {
          stage.shake(6 * (1 - t))
        },
      },
      {
        kind: 'call',
        apply: (stage) => stage.sink(),
      },
      {
        kind: 'hold',
        duration: 400,
      },
      {
        kind: 'call',
        apply: (stage) => stage.setTimeScale(1),
      },
    ],
  }
}

/** The lines pull harder. */
export function tensionBeat(tension: number): Beat<SeaStage> {
  return {
    id: 'tension',
    group: 'tension',
    steps: [
      {
        kind: 'call',
        apply: (stage) => stage.setTension(tension),
      },
      {
        kind: 'animate',
        duration: 420,
        ease: 'cubicOut' as EaseName,
        apply: (t, stage) => {
          if (tension >= 7) stage.shake(2.5 * t)
        },
      },
    ],
  }
}

/** The sail is set. */
export function trimBeat(trim: SailTrim): Beat<SeaStage> {
  return {
    id: 'trim',
    group: 'trim',
    steps: [
      {
        kind: 'call',
        apply: (stage) => stage.setSailTrim(trim),
      },
    ],
  }
}

/** The boat comes alongside the quay. */
export function arriveBeat(): Beat<SeaStage> {
  return {
    id: 'arrive',
    group: 'travel',
    steps: [
      {
        kind: 'animate',
        duration: 800,
        ease: 'cubicOut' as EaseName,
        apply: (t, stage) => {
          const from = stage.getChartPosition()
          const to = stage.getChartTarget()
          stage.setChartPosition(lerp(from, to, t))
        },
      },
      {
        kind: 'animate',
        duration: 100,
        ease: 'bounceOut' as EaseName,
        apply: (t, stage) => {
          const from = stage.getChartPosition()
          const to = stage.getChartTarget()
          stage.setChartPosition(lerp(from, to, t))
        },
      },
      {
        kind: 'call',
        apply: (stage) => stage.spawnSpray(6),
      },
    ],
  }
}
