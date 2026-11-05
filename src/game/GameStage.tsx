/**
 * The stage: the one place the game's canvas lives.
 *
 * A screen that wants an animated scene puts `<GameStage />` where the
 * picture goes. The canvas is created once for the whole session and moved
 * into whichever stage is on screen, so there is exactly one WebGL context
 * however many screens the player visits.
 *
 * The component is deliberately dumb: it attaches the runtime's canvas and
 * gets out of the way. It never creates a renderer, never decides which scene
 * is on stage, and never reads game state.
 */

import { useEffect, useRef, useState } from 'react'
import { getGameRuntime } from './runtime/GameRuntime.js'

export interface GameStageProps {
  className?: string
  /**
   * What the picture is, for a reader who cannot see it.
   *
   * The canvas itself is hidden from the assistive tree — it is a drawing, not
   * a control — so the stage carries a caption naming what is on it. The
   * string lives with the screen rather than here, because what the stage
   * shows is the screen's business.
   */
  caption?: string
  /** Shown when the browser cannot give us a renderer. */
  fallback?: React.ReactNode
}

export function GameStage({ className, caption, fallback }: GameStageProps): JSX.Element {
  const hostRef = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    let disposed = false
    let detach: (() => void) | undefined

    void getGameRuntime()
      .then((runtime) => {
        if (disposed) return
        detach = runtime.attach(host)
      })
      .catch((error: unknown) => {
        // A runtime that cannot start leaves an empty stage behind, and an
        // empty stage looks like a bug in the drawing rather than a failure
        // to start. Say so.
        console.error('[teresina] the game runtime could not start', error)
        if (!disposed) setFailed(true)
      })

    return () => {
      disposed = true
      detach?.()
    }
  }, [])

  return (
    <div
      ref={hostRef}
      className={className ? `game-stage ${className}` : 'game-stage'}
      data-failed={failed ? 'true' : 'false'}
    >
      {failed ? fallback : null}
      {caption ? <span className="sr-only">{caption}</span> : null}
    </div>
  )
}
