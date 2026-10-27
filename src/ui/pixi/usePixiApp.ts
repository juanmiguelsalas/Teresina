import { useEffect, useState } from 'react'
import type { Application } from 'pixi.js'
import { getPixiApp, getPixiAppSync } from './PixiApp'

export interface UsePixiAppReturn {
  app: Application | null
  ready: boolean
  error: Error | null
}

export function usePixiApp(): UsePixiAppReturn {
  const [app, setApp] = useState<Application | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    let mounted = true

    async function init() {
      try {
        const existing = getPixiApp()
        if (existing) {
          if (mounted) {
            setApp(existing)
            setReady(true)
          }
          return
        }

        setError(new Error('PixiJS Application not initialized. Ensure PixiCanvas is mounted.'))
      } catch (err) {
        if (mounted) {
          setError(err as Error)
        }
      }
    }

    init()

    return () => {
      mounted = false
    }
  }, [])

  return { app, ready, error }
}

export function usePixiAppSync(): Application {
  return getPixiAppSync()
}
