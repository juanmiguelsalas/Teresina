/**
 * CartapestaBackdrop — the 3D paper diorama behind the DOM paper UI.
 *
 * Mounts a single fixed <canvas> and drives CartapestaRuntime from the game
 * store. If the host cannot create a WebGL context (jsdom, very old browsers),
 * it renders nothing and the DOM screens stand alone, exactly like the old
 * isometric fallback.
 */

import { useEffect, useRef, useState } from 'react'
import { CartapestaRuntime } from '../../cartapesta/runtime.js'
import { useGameStore } from '../../app/store.js'

function canHostWebGL(): boolean {
  if (typeof document === 'undefined') return false

  try {
    const canvas = document.createElement('canvas')

    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
  } catch {
    return false
  }
}

export function CartapestaBackdrop(): JSX.Element | null {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [supported] = useState(canHostWebGL)

  useEffect(() => {
    if (!supported) return

    const canvas = canvasRef.current

    if (!canvas) return

    const runtime = new CartapestaRuntime(canvas, () => {
      const state = useGameStore.getState()

      return { activeTab: state.activeTab, phase: state.game.phase, era: state.game.era }
    })

    runtime.start()

    return () => runtime.dispose()
  }, [supported])

  if (!supported) return null

  return <canvas ref={canvasRef} className="cartapesta-canvas" aria-hidden="true" />
}
