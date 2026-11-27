/**
 * IsometricGameUI — React wrapper for the PixiJS v8 isometric UI.
 *
 * Mounts a <canvas>, initialises GameUI (async), and keeps it synced
 * with the Zustand game store. Renders the isometric harbour/sea/HUD
 * on top of (or instead of) the React DOM UI.
 *
 * If the environment cannot host a Pixi renderer (no canvas/WebGL, or a
 * non-browser host such as jsdom in tests), it degrades to the accessible
 * DOM `GameShell` so the game stays playable and its copy stays in the DOM.
 */
import { useEffect, useRef, useState } from 'react'
import { GameUI } from '../../ui-isometric/system/GameUI.js'
import { GameShell } from './GameShell.js'

// Synchronous capability probe: jsdom and other non-browser hosts return
// null from getContext, so we can fall back on the very first render instead
// of waiting for the async Pixi init to reject a tick later.
function canHostCanvas(): boolean {
  if (typeof document === 'undefined') return false
  try {
    return document.createElement('canvas').getContext('2d') !== null
  } catch {
    return false
  }
}

export function IsometricGameUI(): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gameUIRef = useRef<GameUI | null>(null)
  const [failed, setFailed] = useState(() => !canHostCanvas())

  useEffect(() => {
    if (failed) return
    const canvas = canvasRef.current
    if (!canvas) return

    const ui = new GameUI({ canvas })
    gameUIRef.current = ui

    ui.init()
      .then(() => {
        ui.mount()
      })
      .catch((err) => {
        console.error('Failed to initialize PixiJS renderer:', err)
        gameUIRef.current = null
        setFailed(true)
      })

    return () => {
      ui.destroy()
      gameUIRef.current = null
    }
  }, [failed])

  if (failed) {
    return <GameShell />
  }

  return (
    <div className="isometric-game-ui" style={{ width: '100%', height: '100%', display: 'block' }}>
      <canvas ref={canvasRef} />
    </div>
  )
}
