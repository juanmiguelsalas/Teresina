/**
 * The last pass over the picture.
 *
 * Two quiet things happen to every frame before the player sees it: a grain,
 * so the gradients never band, and a vignette, so the eye is held in the
 * middle of the picture. Both are tuned to sit under notice — the picture
 * should simply feel photographed rather than plotted.
 */

import {
  Container,
  Graphics,
  NoiseFilter,
  Rectangle,
  Sprite,
  type Renderer,
  type Texture,
} from 'pixi.js'
import { SHADOW } from '../art/palette.js'

const VIGNETTE_SIZE = 256
const VIGNETTE_SPREAD = 1.32
const GRAIN = 0.045
const EDGE_DARK = 0.3

export class PostFX {
  /** The grain filter. Hang it on the scene root, above every scene. */
  readonly grain = new NoiseFilter({ noise: GRAIN, seed: 7 })
  /** The vignette overlay. Hang it on the stage, above the scenes. */
  readonly overlay = new Container()

  private readonly vignette = new Sprite()
  private width = 1
  private height = 1

  constructor(renderer: Renderer) {
    this.vignette.texture = bakeVignette(renderer)
    this.vignette.alpha = 0.9
    this.overlay.addChild(this.vignette)
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)

    const size = Math.max(this.width, this.height) * VIGNETTE_SPREAD
    this.vignette.width = size
    this.vignette.height = size
    this.vignette.x = this.width * 0.5 - size * 0.5
    this.vignette.y = this.height * 0.5 - size * 0.5
  }
}

/** A radial falloff baked once: clear in the middle, dark at the rim. */
function bakeVignette(renderer: Renderer): Texture {
  const g = new Graphics()
  const layers = 18
  const half = VIGNETTE_SIZE / 2

  for (let i = layers; i >= 1; i--) {
    const t = i / layers
    const eased = t * t * (3 - 2 * t)
    g.circle(half, half, half * t).fill({
      color: SHADOW,
      alpha: (EDGE_DARK / layers) * (0.4 + eased * 1.3),
    })
  }

  const texture = renderer.generateTexture({
    target: g,
    frame: new Rectangle(0, 0, VIGNETTE_SIZE, VIGNETTE_SIZE),
    resolution: 1,
    antialias: true,
  })
  g.destroy()
  return texture
}
