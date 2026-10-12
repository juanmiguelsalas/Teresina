/**
 * §10.7: Weather visual effects layer.
 * Renders wind streaks, rain particles, fog, and storm waves.
 */
import { Container, Graphics } from 'pixi.js'
import { WeatherHazard } from '../../core/sea/dynamicWeather.js'
import { PALETTE } from './palette.js'

export interface WeatherFxOptions {
  tension?: number
  windStrength?: number
  windDirection?: string
  isFog?: boolean
  time?: number
  hazard?: WeatherHazard
}

export class WeatherFx {
  public static renderWeather(options: WeatherFxOptions): Container {
    const root = new Container()
    const {
      tension = 0,
      windStrength = 1,
      isFog = false,
      time = 0,
      hazard = WeatherHazard.None,
    } = options

    // Fog / Mist overlay
    if (isFog || hazard === WeatherHazard.CaligoFog) {
      const fogAlpha = hazard === WeatherHazard.CaligoFog ? 0.55 : 0.35
      const fogGfx = new Graphics()
      fogGfx.rect(0, 0, 2048, 1024)
      fogGfx.fill({ color: PALETTE.salt_white, alpha: fogAlpha })
      root.addChild(fogGfx)
    }

    // Wind streaks
    const windGfx = new Graphics()
    const streakCount = Math.min(24, Math.floor(windStrength * 6))
    for (let i = 0; i < streakCount; i++) {
      const sx = ((i * 137 + time * 350) % 2200) - 100
      const sy = 120 + ((i * 79) % 500)
      const length = 40 + windStrength * 25
      windGfx.moveTo(sx, sy)
      windGfx.lineTo(sx + length, sy + 4)
      windGfx.stroke({ color: PALETTE.salt_white, width: 1.5, alpha: 0.25 })
    }
    root.addChild(windGfx)

    // Storm / Squall Rain (when tension is high, >= 8)
    if (tension >= 8) {
      const rainGfx = new Graphics()
      const rainCount = Math.min(60, tension * 5)
      for (let i = 0; i < rainCount; i++) {
        const rx = ((i * 73 + time * 600) % 2100) - 50
        const ry = ((i * 47 + time * 800) % 1100) - 50
        rainGfx.moveTo(rx, ry)
        rainGfx.lineTo(rx - 15, ry + 35)
        rainGfx.stroke({ color: PALETTE.salt_white, width: 1.5, alpha: 0.4 })
      }
      root.addChild(rainGfx)
    }

    // Storm Lightning flash (when tension >= 10, periodic flicker)
    if (tension >= 10 && Math.sin(time * 5) > 0.94) {
      const flashGfx = new Graphics()
      flashGfx.rect(0, 0, 2048, 1024)
      flashGfx.fill({ color: PALETTE.salt_white, alpha: 0.2 })
      root.addChild(flashGfx)
    }

    return root
  }
}
