import { useEffect } from 'react'
import { useGameStore } from '../../../app/store.js'
import type { EmittedEvent, SortiePhase, Wind } from '../../../core/types.js'
import { getPixiApp } from '../PixiApp'
import { SeaScene } from '../scenes/SeaScene'
import { HarborScene } from '../scenes/HarborScene'
import { SqueroScene } from '../scenes/SqueroScene'
import { TitleScene } from '../scenes/TitleScene'
import { MarketScene } from '../scenes/MarketScene'

export type SceneType = 'sea' | 'harbor' | 'squero' | 'title' | 'market' | null

export interface SceneContext {
  phase: string
  sortie?: {
    phase: SortiePhase
    tension: number
    prevailingWind: Wind
    block: number
    paired: boolean
    hold: unknown[]
    currentHaul?: unknown[]
    pendingStorm?: unknown
    pendingSieve?: unknown
  }
  era: string
  date: { year: number; season: string; day: number }
  cash: number
  boat: { condition: Record<string, number> }
  family: { morale: number }
  reputation: Record<string, number>
  emitted: EmittedEvent[]
  activeTab: string
}

let currentScene: SceneType = null
const sceneInstances: Map<
  SceneType,
  { mount: () => void; unmount: () => void; update: (ctx: SceneContext) => void }
> = new Map()

function getSceneType(activeTab: string, phase: string): SceneType {
  switch (activeTab) {
    case 'seatable':
    case 'game':
      return 'sea'
    case 'harbor':
      return 'harbor'
    case 'squero':
    case 'saileditor':
    case 'lab':
      return 'squero'
    case 'title':
      return 'title'
    case 'market':
      return 'market'
    default:
      if (phase === 'sea') return 'sea'
      if (phase === 'market') return 'market'
      if (phase === 'land') return 'harbor'
      return null
  }
}

export function PixiGameSync(): null {
  const activeTab = useGameStore((s) => s.activeTab)
  const phase = useGameStore((s) => s.game.phase)
  const sortie = useGameStore((s) => s.game.sortie)
  const era = useGameStore((s) => s.game.era)
  const date = useGameStore((s) => s.game.date)
  const cash = useGameStore((s) => s.game.cash)
  const boat = useGameStore((s) => s.game.boat)
  const family = useGameStore((s) => s.game.family)
  const reputation = useGameStore((s) => s.game.reputation)
  const emitted = useGameStore((s) => s.emitted)

  const sceneType = getSceneType(activeTab, phase)

  useEffect(() => {
    const app = getPixiApp()
    if (!app) return

    if (sceneType !== currentScene) {
      if (currentScene && sceneInstances.has(currentScene)) {
        sceneInstances.get(currentScene)?.unmount()
      }
      currentScene = sceneType

      if (sceneType && sceneInstances.has(sceneType)) {
        sceneInstances.get(sceneType)?.mount()
      }
    }

    if (sceneType && sceneInstances.has(sceneType)) {
      const context: SceneContext = {
        phase,
        sortie: sortie
          ? {
              phase: sortie.phase,
              tension: sortie.tension,
              prevailingWind: sortie.prevailingWind,
              block: sortie.block,
              paired: sortie.paired,
              hold: sortie.hold,
              currentHaul: sortie.currentHaul,
              pendingStorm: sortie.pendingStorm,
              pendingSieve: sortie.pendingSieve,
            }
          : undefined,
        era,
        date,
        cash,
        boat,
        family,
        reputation,
        emitted,
        activeTab,
      }
      sceneInstances.get(sceneType)?.update(context)
    }
  }, [activeTab, phase, sortie, era, date, cash, boat, family, reputation, emitted])

  useEffect(() => {
    const app = getPixiApp()
    if (!app) return

    const scenes = [
      { key: 'sea', instance: new SeaScene(app) },
      { key: 'harbor', instance: new HarborScene(app) },
      { key: 'squero', instance: new SqueroScene(app) },
      { key: 'title', instance: new TitleScene(app) },
      { key: 'market', instance: new MarketScene(app) },
    ]

    sceneInstances.clear()
    for (const { key, instance } of scenes) {
      sceneInstances.set(key as SceneType, {
        mount: () => instance.mount(),
        unmount: () => instance.unmount(),
        update: (ctx: SceneContext) => instance.update(ctx),
      })
    }

    if (sceneType && sceneInstances.has(sceneType)) {
      sceneInstances.get(sceneType)?.mount()
    }

    return () => {
      for (const [, instance] of sceneInstances) {
        instance.unmount()
      }
      sceneInstances.clear()
      currentScene = null
    }
  }, [])

  return null
}
