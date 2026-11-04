/**
 * The store bridge.
 *
 * The rules core is discrete; the screen is continuous. This is where the two
 * meet. The bridge listens to the store outside React and hands the game layer
 * two things on every change:
 *
 *   - a view model for the scene on stage
 *   - the presentation events the simulation emitted since the last change
 *
 * The second one is the important half. `EmittedEvent` already carries
 * CARD_REVEALED, HAUL_DRAWN, STORM, TRAVEL, SAIL_TRIMMED and the rest — §13.4
 * wrote them for exactly this job. A beat is played for an event, not for a
 * button press, so the animation and the simulation can never disagree about
 * what happened.
 */

import { useGameStore, type GameStoreState } from '../../app/store.js'
import type { EmittedEvent } from '../../core/types.js'
import type { GameRuntime } from '../runtime/GameRuntime.js'
import type { SceneId } from '../runtime/Scene.js'
import { sceneForState } from './sceneMap.js'
import {
  dawnView,
  epilogueView,
  harborView,
  landView,
  marketView,
  nightView,
  prepView,
  seaView,
  settlementView,
  squeroView,
  titleView,
} from './selectors.js'
import { windDirectionToRadians, type WindDirection } from '../../core/types.js'
import type { TransitionConfig } from '../runtime/SceneDirector.js'

/** Build the view model the given scene draws from. */
export function buildView(sceneId: SceneId | null, state: GameStoreState): unknown {
  switch (sceneId) {
    case 'title':
      return titleView(state)
    case 'dawn':
      return dawnView(state)
    case 'prep':
      return prepView(state)
    case 'sea':
      return seaView(state)
    case 'market':
      return marketView(state)
    case 'land':
      return landView(state)
    case 'night':
      return nightView(state)
    case 'harbor':
      return harborView(state)
    case 'squero':
      return squeroView(state)
    case 'settlement':
      return settlementView(state)
    case 'epilogue':
      return epilogueView(state)
    default:
      return null
  }
}

/**
 * Watch the store and drive the runtime.
 * Returns the unsubscribe function.
 */
export function connectStoreBridge(runtime: GameRuntime): () => void {
  let lastEmitted: EmittedEvent[] = []
  let lastEmittedCount = 0
  let lastSceneId: SceneId | null = null
  let lastSeed: string | null = null
  let frame = 0

  /**
   * The events the simulation produced since the last time we looked.
   *
   * The store appends to `emitted` for most of the day and replaces it
   * wholesale at dawn, when the day's deck is built. A replaced array is all
   * new; an appended one is only its tail.
   */
  const takeNewEvents = (emitted: EmittedEvent[]): EmittedEvent[] => {
    if (emitted !== lastEmitted) {
      lastEmitted = emitted
      lastEmittedCount = emitted.length
      return emitted.slice()
    }
    if (emitted.length <= lastEmittedCount) return []
    const fresh = emitted.slice(lastEmittedCount)
    lastEmittedCount = emitted.length
    return fresh
  }

  const handle = (state: GameStoreState): void => {
    const sequence = ++frame

    if (state.game.seed !== lastSeed) {
      lastSeed = state.game.seed
      runtime.setSeed(state.game.seed)
    }

    const sceneId = sceneForState(state.activeTab, state.game.phase)
    const emitted = takeNewEvents(state.emitted)
    const view = buildView(sceneId, state)

    if (sceneId !== lastSceneId) {
      lastSceneId = sceneId

      // Build transition config for travel scenes with wind direction
      let transition: TransitionConfig | undefined
      if (
        (sceneId === 'sea' || lastSceneId === 'sea') &&
        (sceneId === 'harbor' ||
          sceneId === 'settlement' ||
          sceneId === 'squero' ||
          sceneId === 'market' ||
          sceneId === 'land' ||
          lastSceneId === 'harbor' ||
          lastSceneId === 'settlement' ||
          lastSceneId === 'squero' ||
          lastSceneId === 'market' ||
          lastSceneId === 'land')
      ) {
        const viewWind = (view as { wind?: { direction: string } }).wind
        if (viewWind?.direction) {
          transition = {
            kind: 'wipe',
            duration: 600,
            ease: 'cubicInOut',
            direction: windDirectionToRadians(viewWind.direction as WindDirection),
          }
        }
      }

      void runtime.showScene(sceneId, view, transition).then(() => {
        if (sequence !== frame) return
        runtime.director.activeScene?.onEvents(emitted)
      })
      return
    }

    runtime.updateView(view)
    runtime.director.activeScene?.onEvents(emitted)
  }

  const unsubscribe = useGameStore.subscribe(handle)
  handle(useGameStore.getState())

  return unsubscribe
}
