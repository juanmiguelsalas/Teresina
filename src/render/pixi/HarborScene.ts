/**
 * §10.5: Harbor (portocanale di Bellaria) background scene.
 * Naïve painted marine landscape in the closed 12-color palette.
 */
import { Container, Graphics } from 'pixi.js'
import type { EraId } from '../../core/types.js'
import { PALETTE } from './palette.js'

export interface HarborSceneOptions {
  era: EraId
  time?: number
  sceneType?: 'harbor' | 'sea' | 'dawn' | 'title'
}

export class HarborScene {
  public static renderScene(options: HarborSceneOptions): Container {
    const root = new Container()
    const { time = 0 } = options

    // --- Sky & Atmosphere ---
    const skyGfx = new Graphics()
    // Soft morning horizon sky
    skyGfx.rect(0, 0, 2048, 510)
    skyGfx.fill({ color: PALETTE.salt_white })

    // Warm dawn glow band
    skyGfx.rect(0, 420, 2048, 90)
    skyGfx.fill({ color: PALETTE.sand, alpha: 0.6 })
    root.addChild(skyGfx)

    // --- Distant Horizon & Open Sea ---
    const seaGfx = new Graphics()
    seaGfx.rect(0, 500, 2048, 524)
    seaGfx.fill({ color: PALETTE.adriatic_blue })
    root.addChild(seaGfx)

    if (options.sceneType !== 'sea') {
      // Distant breakwater / molo jetty silhouette (left side)
      const jettyGfx = new Graphics()
      jettyGfx.poly([0, 520, 480, 515, 520, 535, 0, 560])
      jettyGfx.fill({ color: PALETTE.filler_grey })
      jettyGfx.stroke({ color: PALETTE.pitch_black, width: 2 })

      // Harbor beacon tower (faro verde del molo)
      jettyGfx.rect(460, 465, 18, 52)
      jettyGfx.fill({ color: PALETTE.salt_white })
      jettyGfx.stroke({ color: PALETTE.pitch_black, width: 2 })
      // Beacon lamp
      jettyGfx.circle(469, 460, 7)
      jettyGfx.fill({ color: PALETTE.brick_red })
      root.addChild(jettyGfx)

      // Foreground Canal Wall (Portocanale)
      const wallGfx = new Graphics()
      wallGfx.poly([1550, 720, 2048, 660, 2048, 1024, 1420, 1024])
      wallGfx.fill({ color: PALETTE.warm_wood })
      wallGfx.stroke({ color: PALETTE.pitch_black, width: 3 })

      // Cast iron mooring bollards (bitte) on the quay
      wallGfx.rect(1620, 690, 22, 38)
      wallGfx.fill({ color: PALETTE.pitch_black })
      wallGfx.circle(1631, 688, 14)
      wallGfx.fill({ color: PALETTE.pitch_black })

      wallGfx.rect(1840, 645, 20, 36)
      wallGfx.fill({ color: PALETTE.pitch_black })
      wallGfx.circle(1850, 643, 13)
      wallGfx.fill({ color: PALETTE.pitch_black })
      root.addChild(wallGfx)
    }

    // --- Water Ripples & Wake ---
    const waveGfx = new Graphics()
    for (let row = 0; row < 6; row++) {
      const y = 560 + row * 45
      const waveOffset = Math.sin(time * 2 + row * 1.5) * 15
      waveGfx.moveTo(200 + waveOffset, y)
      waveGfx.bezierCurveTo(600 + waveOffset, y + 8, 1000 + waveOffset, y - 8, 1500 + waveOffset, y)
      waveGfx.stroke({ color: PALETTE.salt_white, width: 2, alpha: 0.35 })
    }
    root.addChild(waveGfx)

    return root
  }
}
