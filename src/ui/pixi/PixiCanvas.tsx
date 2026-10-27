import { useEffect, useRef, useState } from 'react'
import { createPixiApp, destroyPixiApp, resizeApp, getPixiAppSync } from './PixiApp'

interface PixiCanvasProps {
  className?: string
  style?: React.CSSProperties
  width?: number
  height?: number
  priority?: boolean
}

export function PixiCanvas({
  className = '',
  style = {},
  width,
  height,
  priority = false,
}: PixiCanvasProps): JSX.Element {
  const canvasRef = useRef<HTMLDivElement>(null)
  const [initialized, setInitialized] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const resizeObserverRef = useRef<ResizeObserver | null>(null)
  const lastDimensions = useRef<{ width: number; height: number }>({ width: 0, height: 0 })

  useEffect(() => {
    let mounted = true

    async function init() {
      if (!canvasRef.current) return

      try {
        const container = canvasRef.current
        const rect = container.getBoundingClientRect()
        const w = width ?? Math.max(1, Math.floor(rect.width))
        const h = height ?? Math.max(1, Math.floor(rect.height))

        lastDimensions.current = { width: w, height: h }

        await createPixiApp({ width: w, height: h })

        const app = getPixiAppSync()
        container.appendChild(app.canvas)

        app.canvas.style.position = 'absolute'
        app.canvas.style.top = '0'
        app.canvas.style.left = '0'
        app.canvas.style.width = '100%'
        app.canvas.style.height = '100%'
        app.canvas.style.display = 'block'
        app.canvas.style.pointerEvents = 'none'

        if (mounted) {
          setInitialized(true)
        }
      } catch (err) {
        if (mounted) {
          setError(err as Error)
        }
      }
    }

    if (priority || document.readyState === 'complete') {
      init()
    } else {
      window.addEventListener('load', init, { once: true })
    }

    return () => {
      mounted = false
      window.removeEventListener('load', init)
    }
  }, [priority, width, height])

  useEffect(() => {
    if (!initialized || !canvasRef.current) return

    const container = canvasRef.current

    resizeObserverRef.current = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: w, height: h } = entry.contentRect
        const newW = Math.max(1, Math.floor(w))
        const newH = Math.max(1, Math.floor(h))

        if (newW !== lastDimensions.current.width || newH !== lastDimensions.current.height) {
          lastDimensions.current = { width: newW, height: newH }
          resizeApp(newW, newH)
        }
      }
    })

    resizeObserverRef.current.observe(container)

    return () => {
      resizeObserverRef.current?.disconnect()
      resizeObserverRef.current = null
    }
  }, [initialized])

  useEffect(() => {
    return () => {
      if (!priority) {
        destroyPixiApp()
      }
    }
  }, [priority])

  if (error) {
    return (
      <div
        ref={canvasRef}
        className={className}
        style={{ ...style, minWidth: width ?? 400, minHeight: height ?? 300 }}
        role="img"
        aria-label="PixiJS canvas failed to initialize"
      >
        <div style={{ padding: '1rem', color: 'var(--color-error)', textAlign: 'center' }}>
          Failed to initialize WebGL canvas
        </div>
      </div>
    )
  }

  return (
    <div
      ref={canvasRef}
      className={`relative overflow-hidden ${className}`}
      style={{
        ...style,
        minWidth: width ?? 400,
        minHeight: height ?? 300,
        width: '100%',
        height: '100%',
      }}
      aria-hidden="true"
    />
  )
}
