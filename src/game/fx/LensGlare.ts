/**
 * Lens Glare / God Rays.
 *
 * Radial streaks and ghosts from the bright sources in the frame — the sun on
 * the water, the moon over the harbour, the lamp at the quay.
 *
 * All of it is baked: a streak picture and a glow picture, drawn as sprites
 * with additive blending. The rotation follows the camera, and the ghosts are
 * scaled copies of the glow with a chromatic tint, which is what a lens does
 * with a bright point.
 */

import { Container, Sprite } from 'pixi.js'
import { createGlowTexture, createStreakTexture } from './textures.js'
import { respectsReducedMotion } from '../runtime/motion.js'
import { GHOST_WARM, GHOST_COOL, GHOST_GREEN, GHOST_MAGENTA } from '../art/palette.js'

/** How many ghosts the bright source throws. */
const GHOST_COUNT = 4

export interface LensGlareOptions {
  width: number
  height: number
}

export interface LensGlare {
  readonly container: Container
  update(dt: number, cameraRotation: number): void
  resize(width: number, height: number): void
  setSourcePosition(x: number, y: number): void
  setSunStrength(value: number): void
  setStorm(value: boolean): void
  setIntensity(value: number): void
  destroy(): void
}

export function createLensGlare(options: LensGlareOptions): LensGlare {
  const container = new Container()

  const streaks = new Sprite(createStreakTexture())
  streaks.anchor.set(0.5)
  streaks.blendMode = 'add'
  streaks.alpha = 0.5

  const glow = new Sprite(createGlowTexture())
  glow.anchor.set(0.5)
  glow.blendMode = 'add'

  const ghosts: Sprite[] = []
  for (let i = 0; i < GHOST_COUNT; i++) {
    const ghost = new Sprite(createGlowTexture())
    ghost.anchor.set(0.5)
    ghost.blendMode = 'add'
    ghost.tint = GHOST_TINTS[i]!
    ghosts.push(ghost)
  }

  container.addChild(glow, streaks, ...ghosts)

  let _intensity = 1.0
  let _time = 0
  let _sunStrength = 0
  let _storm = false
  let _width = options.width
  let _height = options.height
  let _sourceX = options.width * 0.5
  let _sourceY = options.height * 0.18

  function layout(): void {
    const radius = Math.max(_width, _height)

    glow.scale.set((radius * 0.5) / glow.texture.width)
    glow.x = _sourceX
    glow.y = _sourceY

    streaks.scale.set((radius * 0.9) / streaks.texture.width)
    streaks.x = _sourceX
    streaks.y = _sourceY

    for (let i = 0; i < ghosts.length; i++) {
      const ghost = ghosts[i]!
      const spread = (i + 1) * radius * 0.12
      const scale = (radius * (0.12 + i * 0.05)) / ghost.texture.width
      ghost.scale.set(scale)
      ghost.x = _sourceX + spread
      ghost.y = _sourceY + spread * 0.5
    }
  }

  layout()

  return {
    container,
    update(dt: number, cameraRotation: number) {
      _time += dt

      if (respectsReducedMotion()) {
        container.visible = false
        return
      }

      const enabled = _sunStrength > 0.3 || _storm
      container.visible = enabled
      if (!enabled) return

      streaks.rotation = -cameraRotation

      const pulse = 0.94 + 0.06 * Math.sin(_time * 1.7)
      const strength = _intensity * (_storm ? 0.6 : _sunStrength) * pulse

      glow.alpha = strength * 0.55
      streaks.alpha = strength * 0.4

      for (let i = 0; i < ghosts.length; i++) {
        ghosts[i]!.alpha = strength * 0.18 * Math.pow(0.55, i)
      }
    },
    resize(width: number, height: number) {
      _width = width
      _height = height
      layout()
    },
    setSourcePosition(x: number, y: number) {
      _sourceX = x
      _sourceY = y
      layout()
    },
    setSunStrength(value: number) {
      _sunStrength = Math.max(0, Math.min(1, value))
    },
    setStorm(value: boolean) {
      _storm = value
    },
    setIntensity(value: number) {
      _intensity = Math.max(0, value)
    },
    destroy() {
      container.destroy({ children: true })
    },
  }
}

/** The colour each ghost takes, from the centre outwards. */
const GHOST_TINTS = [GHOST_WARM, GHOST_COOL, GHOST_GREEN, GHOST_MAGENTA]
