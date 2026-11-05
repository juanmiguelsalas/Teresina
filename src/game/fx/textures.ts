/**
 * Baked textures for the screen-space effects.
 *
 * The vignette, the glare and the streaks are all static pictures that only
 * change in size, position and tint. Baking them once and drawing them as
 * sprites keeps them off the shader path entirely — no custom GLSL, no
 * per-frame filter passes, and they scale with the frame for free.
 */

import { Texture } from 'pixi.js'

/**
 * Set a texture's wrap mode.
 *
 * PixiJS reads the wrap mode when the texture reaches the GPU. Changing the
 * style afterwards does not push it through: the style has to be told to
 * update, or the texture keeps clamping and a tiling surface draws once.
 */
export function setAddressMode(texture: Texture, mode: 'repeat' | 'clamp-to-edge'): void {
  texture.source.addressMode = mode
  texture.source.style.update()
}

/** A black frame that closes in at the edges. */
export function createVignetteTexture(size = 256): Texture {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size

  const ctx = canvas.getContext('2d')!
  const half = size / 2
  const gradient = ctx.createRadialGradient(half, half, size * 0.18, half, half, size * 0.72)
  gradient.addColorStop(0, 'rgba(0,0,0,0)')
  gradient.addColorStop(0.55, 'rgba(0,0,0,0.18)')
  gradient.addColorStop(0.82, 'rgba(0,0,0,0.55)')
  gradient.addColorStop(1, 'rgba(0,0,0,0.92)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)

  return Texture.from(canvas)
}

/** A soft round glow that falls off from the middle. */
export function createGlowTexture(size = 256): Texture {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size

  const ctx = canvas.getContext('2d')!
  const half = size / 2
  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half)
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(0.25, 'rgba(255,255,255,0.55)')
  gradient.addColorStop(0.6, 'rgba(255,255,255,0.16)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)

  return Texture.from(canvas)
}

/** Radial streaks that radiate from the middle of the picture. */
export function createStreakTexture(size = 256, streaks = 12): Texture {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size

  const ctx = canvas.getContext('2d')!
  const half = size / 2
  ctx.translate(half, half)

  for (let i = 0; i < streaks; i++) {
    const angle = (i / streaks) * Math.PI * 2
    const length = half * (0.55 + ((i * 37) % 11) / 22)
    const width = size * 0.012

    const gradient = ctx.createLinearGradient(
      0,
      0,
      Math.cos(angle) * length,
      Math.sin(angle) * length,
    )
    gradient.addColorStop(0, 'rgba(255,255,255,0.85)')
    gradient.addColorStop(0.35, 'rgba(255,255,255,0.28)')
    gradient.addColorStop(1, 'rgba(255,255,255,0)')

    ctx.save()
    ctx.rotate(angle)
    ctx.fillStyle = gradient
    ctx.fillRect(0, -width / 2, length, width)
    ctx.restore()
  }

  return Texture.from(canvas)
}
