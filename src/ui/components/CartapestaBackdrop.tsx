/**
 * CartapestaBackdrop — interactive 3D paper diorama centerpiece.
 *
 * Mounts a single fixed <canvas>, drives CartapestaRuntime from the game store,
 * and routes 3D raycast clicks (sail trim, zone buoys, boat inspection) back to
 * store actions. Falls back to nothing when WebGL is unavailable.
 */

import { useEffect, useRef, useState } from 'react'
import { CartapestaRuntime } from '../../cartapesta/runtime.js'
import { AppTab, useGameStore } from '../../app/store.js'
import type { SailTrim, ZoneId } from '../../core/types.js'

const NEXT_TRIM: Record<SailTrim, SailTrim> = {
  reefed: 'balanced',
  balanced: 'full',
  full: 'reefed',
}

function canHostWebGL(): boolean {
  if (typeof document === 'undefined') {
    return false
  }

  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
  } catch {
    return false
  }
}

function handle3DInteract(interactId: string): void {
  const store = useGameStore.getState()
  const { game, stepSea, setActiveTab, setSelectedSeaZone } = store

  if (interactId === 'boat:sail' && game.phase === 'sea' && game.sortie) {
    const cur: SailTrim = game.sortie.sailTrim ?? 'balanced'
    const heading = game.sortie.tackHeading ?? 'beam'
    stepSea({ type: 'SET_SAIL_TRIM', trim: NEXT_TRIM[cur], heading })
    return
  }

  if (interactId === 'boat:hull' || interactId === 'boat:gear') {
    if (game.phase !== 'sea') {
      setActiveTab(AppTab.Squero)
    }
    return
  }

  if (interactId.startsWith('zone:')) {
    const zone = interactId.slice(5) as ZoneId
    setSelectedSeaZone(zone)
  }
}

export function CartapestaBackdrop(): JSX.Element | null {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const runtimeRef = useRef<CartapestaRuntime | null>(null)
  const [supported] = useState(canHostWebGL)
  const cameraResetTick = useGameStore((s) => s.cameraResetTick)

  useEffect(() => {
    if (!supported) {
      return
    }

    const canvas = canvasRef.current
    if (!canvas) {
      return
    }

    const runtime = new CartapestaRuntime(
      canvas,
      () => {
        const state = useGameStore.getState()
        return {
          activeTab: state.activeTab,
          phase: state.game.phase,
          era: state.game.era,
          boat: state.game.boat,
          sail: state.game.sail,
          sortie: state.game.sortie,
          stopMotionProps: state.stopMotionProps,
        }
      },
      handle3DInteract,
    )

    runtimeRef.current = runtime
    runtime.start()

    const isDev = process.env.NODE_ENV !== 'production'
    if (isDev) {
      // Dev-only QA handle: lets tooling A/B the post chain from the console.
      ;(window as unknown as { __teresina3d?: CartapestaRuntime }).__teresina3d = runtime
    }

    return () => {
      runtimeRef.current = null
      if (isDev) {
        delete (window as unknown as { __teresina3d?: CartapestaRuntime }).__teresina3d
      }
      runtime.dispose()
    }
  }, [supported])

  useEffect(() => {
    if (cameraResetTick > 0) {
      runtimeRef.current?.resetCamera()
    }
  }, [cameraResetTick])

  if (!supported) {
    return null
  }

  return (
    <canvas
      ref={canvasRef}
      className="cartapesta-canvas"
      data-interactive="true"
      aria-hidden="true"
    />
  )
}
