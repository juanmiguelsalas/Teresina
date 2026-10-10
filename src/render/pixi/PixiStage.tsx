/**
 * Canvas host component embedding the PixiJS v8 marine renderer.
 * Keeps UI purely in HTML/React DOM and delegates animated boat/harbor rendering to Pixi.
 */
import React, { useEffect, useRef } from 'react'
import { Application, Container } from 'pixi.js'
import type { BoatState, EraId, SailDesign, Scar } from '../../core/types.js'
import { BoatRenderer } from './BoatRenderer.js'
import { HarborScene } from './HarborScene.js'
import { WeatherFx } from './WeatherFx.js'
import { createEraFilter } from './EraColorMatrix.js'

export interface PixiStageProps {
  boat?: BoatState
  sails?: SailDesign
  scars?: Scar[]
  era?: EraId
  sceneType?: 'harbor' | 'sea' | 'dawn' | 'title'
  tension?: number
  windStrength?: number
  isFog?: boolean
  className?: string
  fallbackSrc?: string
  fallbackAlt?: string
}

const DEFAULT_BOAT: BoatState = {
  condition: { hull: 85, rigging: 80, sails: 85, paint: 80, gear: 80, engine: 100 },
  hi: { hull: 90, rigging: 90, sails: 90, paint: 95 },
  hold: 8,
  hasEngine: false,
  hasIceBox: false,
  hasRadio: false,
  gearType: 'net',
  fiberglass: false,
  syntheticSails: false,
}

const DEFAULT_SAILS: SailDesign = {
  baseColor: 'ochre',
  pattern: 'bands_2',
  patternColor: 'brick_red',
  symbol: 'sun_wheel',
  symbolColor: 'pitch_black',
  symbolPosition: 'center',
}

export const PixiStage: React.FC<PixiStageProps> = ({
  boat = DEFAULT_BOAT,
  sails = DEFAULT_SAILS,
  scars = [],
  era = 'e1',
  sceneType = 'harbor',
  tension = 0,
  windStrength = 1,
  isFog = false,
  className = '',
  fallbackSrc,
  fallbackAlt,
}) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const appRef = useRef<Application | null>(null)
  const propsRef = useRef({
    boat,
    sails,
    scars,
    era,
    sceneType,
    tension,
    windStrength,
    isFog,
  })

  propsRef.current = {
    boat,
    sails,
    scars,
    era,
    sceneType,
    tension,
    windStrength,
    isFog,
  }

  const [isReady, setIsReady] = React.useState<boolean>(false)
  const [hasError, setHasError] = React.useState<boolean>(false)

  useEffect(() => {
    let isMounted = true
    let animationFrameId: number | null = null
    const startTime = performance.now()
    let currentEra = propsRef.current.era

    const initPixi = async () => {
      try {
        const app = new Application()
        await app.init({
          width: 2048,
          height: 1024,
          backgroundAlpha: 0,
          antialias: true,
        })

        if (!isMounted || !containerRef.current) {
          app.destroy(true, { children: true })
          return
        }

        appRef.current = app
        const canvas = app.canvas
        canvas.style.width = '100%'
        canvas.style.height = '100%'
        canvas.style.objectFit = 'contain'
        canvas.style.display = 'block'
        containerRef.current.appendChild(canvas)
        setIsReady(true)

        // World container that receives era grading
        const worldContainer = new Container()
        worldContainer.filters = [createEraFilter(currentEra)]
        app.stage.addChild(worldContainer)

        // Scene layers
        const sceneLayer = new Container()
        const boatLayer = new Container()
        const weatherLayer = new Container()
        worldContainer.addChild(sceneLayer)
        worldContainer.addChild(boatLayer)
        worldContainer.addChild(weatherLayer)

        const tick = () => {
          if (!isMounted) {
            return
          }

          const current = propsRef.current
          const now = performance.now()
          const elapsed = (now - startTime) / 1000

          if (current.era !== currentEra) {
            currentEra = current.era
            worldContainer.filters = [createEraFilter(currentEra)]
          }

          // Redraw layers with explicit destruction to prevent WebGL leaks
          const oldScene = sceneLayer.removeChildren()
          for (const child of oldScene) {
            child.destroy({ children: true })
          }
          sceneLayer.addChild(
            HarborScene.renderScene({
              era: current.era,
              sceneType: current.sceneType,
              time: elapsed,
            }),
          )

          const oldBoat = boatLayer.removeChildren()
          for (const child of oldBoat) {
            child.destroy({ children: true })
          }
          boatLayer.addChild(
            BoatRenderer.renderBoat({
              boat: current.boat,
              sails: current.sails,
              scars: current.scars,
              era: current.era,
              time: elapsed,
              windStrength: current.windStrength,
            }),
          )

          const oldWeather = weatherLayer.removeChildren()
          for (const child of oldWeather) {
            child.destroy({ children: true })
          }
          weatherLayer.addChild(
            WeatherFx.renderWeather({
              tension: current.tension,
              windStrength: current.windStrength,
              isFog: current.isFog,
              time: elapsed,
            }),
          )

          animationFrameId = requestAnimationFrame(tick)
        }

        tick()
      } catch {
        if (isMounted) {
          setHasError(true)
        }
      }
    }

    void initPixi()

    return () => {
      isMounted = false
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId)
      }

      if (appRef.current) {
        const app = appRef.current
        appRef.current = null
        if (app.canvas && app.canvas.parentElement) {
          app.canvas.parentElement.removeChild(
            app.canvas.parentElement.contains(app.canvas) ? app.canvas : app.canvas,
          )
        }
        app.destroy(true, { children: true })
      }
    }
  }, [])

  const showFallback = (!isReady || hasError) && fallbackSrc

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden pointer-events-none select-none ${className}`}
      style={{ minHeight: '300px' }}
    >
      {showFallback && (
        <img
          src={fallbackSrc}
          alt={fallbackAlt ?? ''}
          className="plate-img absolute inset-0 w-full h-full object-cover"
        />
      )}
    </div>
  )
}
