/**
 * IsometricGameUI — React wrapper for the PixiJS v8 isometric UI.
 *
 * Mounts a <canvas>, initialises GameUI (async), and keeps it synced
 * with the Zustand game store. Renders the isometric harbour/sea/HUD
 * on top of (or instead of) the React DOM UI.
 */
import { useEffect, useRef } from 'react'
import { GameUI } from '../../ui-isometric/system/GameUI.js'

export function IsometricGameUI(): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gameUIRef = useRef<GameUI | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ui = new GameUI({ canvas })
    gameUIRef.current = ui

    ui.init().then(() => {
      ui.mount()
    }).catch((err) => {
      console.error('Failed to initialize PixiJS renderer:', err)
      gameUIRef.current = null
    })

    return () => {
      ui.destroy()
      gameUIRef.current = null
    }
  }, [])

  return (
    <div className="isometric-game-ui" style={{ width: '100%', height: '100%', display: 'block' }}>
      <canvas ref={canvasRef} />
    </div>
  )
}
