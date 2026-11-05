/**
 * The sea.
 *
 * Water rendered with a subdivided MeshPlane using Gerstner wave vertex displacement.
 * Layered normal-map displacement for refraction and fake caustics.
 * Fresnel reflection for view-angle dependent sky/water blending.
 *
 * Falls back to tiling sprites + normal-map displacement on low-GPU devices.
 */

import {
  Container,
  DisplacementFilter,
  FillGradient,
  Graphics,
  Sprite,
  TilingSprite,
  Texture,
} from 'pixi.js'
import { clamp, lerp } from '../runtime/Easing.js'
import { respectsReducedMotion, setKeyPoseCallback } from '../runtime/motion.js'
import { GerstnerSurface, createDefaultWaveSpectrum, type GerstnerWave } from './GerstnerMesh.js'
import { setAddressMode } from './textures.js'

/** The size of the baked glint texture, in pixels. */
const GLINT_TEXTURE_SIZE = 64

/**
 * Create the baked glint: a narrow column of dashes that fades out at its
 * sides, so the sun's path on the water has edges.
 */
function createGlintTexture(size: number): Texture {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!

  const rows = 16
  for (let i = 0; i < rows; i++) {
    const y = ((i + 0.5) / rows) * size
    const jitter = ((i * 37) % 13) / 13 - 0.5
    const dashWidth = size * (0.12 + jitter * 0.1)
    const x = size * 0.5 + jitter * size * 0.14

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(x - dashWidth * 0.5, y - 0.5, dashWidth, 1)
  }

  // The column dissolves at its edges.
  const falloff = ctx.createLinearGradient(0, 0, size, 0)
  falloff.addColorStop(0, 'rgba(0,0,0,0)')
  falloff.addColorStop(0.38, 'rgba(0,0,0,1)')
  falloff.addColorStop(0.62, 'rgba(0,0,0,1)')
  falloff.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.globalCompositeOperation = 'destination-in'
  ctx.fillStyle = falloff
  ctx.fillRect(0, 0, size, size)
  ctx.globalCompositeOperation = 'source-over'

  return Texture.from(canvas)
}

/** Create a normal map texture for displacement/refraction */
function createNormalMap(size: number, scale: number, rng: () => number): Texture {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const imageData = ctx.createImageData(size, size)
  const data = imageData.data

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = Math.sin(x * scale + rng() * 0.5) * Math.cos(y * scale + rng() * 0.5)
      const ny = Math.cos(x * scale * 0.7 + rng() * 0.3) * Math.sin(y * scale * 1.3 + rng() * 0.7)
      const nz = 1 - Math.abs(nx) * 0.5 - Math.abs(ny) * 0.5

      const i = (y * size + x) * 4
      data[i] = Math.round((nx * 0.5 + 0.5) * 255) // R = X normal
      data[i + 1] = Math.round((ny * 0.5 + 0.5) * 255) // G = Y normal
      data[i + 2] = Math.round((nz * 0.5 + 0.5) * 255) // B = Z normal
      data[i + 3] = 255
    }
  }

  ctx.putImageData(imageData, 0, 0)
  return Texture.from(canvas)
}

export interface OceanPalette {
  /** The far water, where the sky lies on it. */
  mirror: number
  /** The near water, in the shadow of the viewer. */
  deep: number
  /** The shallow water between them. */
  shallow: number
  crest: number
  /** The colour where the water meets the sky. */
  surface: number
  /** The colour of the sun's path on the water. */
  glint: number
}

export const SEA_PALETTES: Record<string, OceanPalette> = {
  day: {
    mirror: 0xa9c9d5,
    deep: 0x1d4553,
    shallow: 0x5e93a4,
    crest: 0xdfeeea,
    surface: 0x7fa8b4,
    glint: 0xfff1cf,
  },
  dawn: {
    mirror: 0xd8b090,
    deep: 0x22384a,
    shallow: 0x4a6274,
    crest: 0xf0dcc0,
    surface: 0x6a8296,
    glint: 0xffd9a8,
  },
  dusk: {
    mirror: 0xd09a78,
    deep: 0x1c2c40,
    shallow: 0x3c5568,
    crest: 0xf0cfa8,
    surface: 0x587084,
    glint: 0xffc890,
  },
  night: {
    mirror: 0x36495c,
    deep: 0x0c1622,
    shallow: 0x1c2c3c,
    crest: 0x8fa8b8,
    surface: 0x24364a,
    glint: 0xd8e0e8,
  },
  storm: {
    mirror: 0x76868c,
    deep: 0x182a32,
    shallow: 0x39505a,
    crest: 0xc8d4d0,
    surface: 0x425860,
    glint: 0xc8d4d8,
  },
}

interface NormalLayer {
  sprite: Sprite
  speed: number
  scale: number
  displacementScale: number
}

export class Ocean {
  readonly container = new Container()

  private readonly body = new Graphics()
  private readonly feather = new Graphics()
  private readonly glint: TilingSprite
  private readonly foam = new Graphics()

  // Gerstner wave mesh (replaces 4 TilingSprite crest bands)
  private gerstner: GerstnerSurface | null = null
  private gerstnerWaves: GerstnerWave[] = []
  private useGerstner = true

  // Layered normal maps for displacement/refraction
  private readonly normalLayers: NormalLayer[] = []
  private readonly displacement: DisplacementFilter
  private readonly normalMap1: Sprite
  private readonly normalMap2: Sprite

  // Fallback crest bands (for low-GPU)
  private readonly bands: {
    sprite: TilingSprite
    speed: number
    depth: number
    scale: number
  }[] = []

  private palette: OceanPalette = SEA_PALETTES.day!
  private width = 1
  private height = 1
  private horizon = 0.6
  private swell = 0
  private scroll = 0
  private time = 0
  private sunX = 0.5
  private sunStrength = 0
  private foamStrength = 0

  constructor(waveTexture: Texture, displacementTexture: Texture, rng: () => number = Math.random) {
    // Create two normal map layers at different scales/speeds
    this.normalMap1 = new Sprite(createNormalMap(256, 0.05, rng))
    this.normalMap1.renderable = false
    this.normalMap1.anchor.set(0.5)

    this.normalMap2 = new Sprite(createNormalMap(256, 0.12, rng))
    this.normalMap2.renderable = false
    this.normalMap2.anchor.set(0.5)

    // Displacement filter using blended normal maps
    this.displacement = new DisplacementFilter({
      sprite: this.normalMap1,
      scale: 8,
    })

    // Fallback crest bands (original 4-band system)
    const depths = [0.1, 0.32, 0.58, 0.86]
    const speeds = [0.35, 0.6, 0.9, 1.3]
    const scales = [0.4, 0.62, 0.95, 1.45]

    for (let i = 0; i < depths.length; i++) {
      const sprite = new TilingSprite({ texture: waveTexture, width: 1, height: 1 })
      sprite.alpha = 0.5
      this.bands.push({
        sprite,
        speed: speeds[i]!,
        depth: depths[i]!,
        scale: scales[i]!,
      })
    }

    // Baked glint texture
    const glintTexture = createGlintTexture(GLINT_TEXTURE_SIZE)
    this.glint = new TilingSprite({ texture: glintTexture, width: 1, height: 1 })
    this.glint.blendMode = 'add'

    // Order: body, gerstner mesh (or fallback bands), glint, feather, foam, normal maps
    this.container.addChild(this.body)
    for (const band of this.bands) this.container.addChild(band.sprite)
    this.container.addChild(this.glint, this.feather, this.foam)
    this.container.addChild(this.normalMap1, this.normalMap2)

    // Register for reduced motion key poses
    setKeyPoseCallback((progress) => {
      if (progress === 1) {
        const pose = this.getKeyPose(1)
        this.glint.alpha = pose.glintAlpha
        this.normalMap1.x = pose.normalMap1Pos.x
        this.normalMap1.y = pose.normalMap1Pos.y
        this.normalMap1.rotation = pose.normalMap1Pos.rotation
        this.normalMap2.x = pose.normalMap2Pos.x
        this.normalMap2.y = pose.normalMap2Pos.y
        this.normalMap2.rotation = pose.normalMap2Pos.rotation
        const baseDisp = lerp(2, 26, this.swell / 3)
        this.displacement.scale.set(baseDisp, baseDisp * 0.6)
      }
    })
  }

  /**
   * Enable/disable Gerstner wave mesh (for low-GPU fallback).
   * Call after constructor, before first resize.
   */
  setUseGerstner(enabled: boolean): void {
    this.useGerstner = enabled
  }

  /** Initialize the Gerstner mesh (call after resize when dimensions known) */
  private initGerstnerMesh(waterTexture: Texture): void {
    if (this.gerstner) return

    const seaHeight = Math.max(1, this.height - this.horizon)
    const meshWidth = this.width * 1.4
    const meshHeight = seaHeight * 1.2

    // The water texture is tiled across the surface, so it has to wrap.
    setAddressMode(waterTexture, 'repeat')

    this.gerstner = new GerstnerSurface({
      width: meshWidth,
      height: meshHeight,
      segmentsX: 48,
      segmentsY: 32,
      texture: waterTexture,
      repeatX: Math.max(1, Math.round(meshWidth / 310)),
      repeatY: 1,
    })

    // The crests are a drawing on the water, not a texture over it: they
    // should sit under the light, not on top of it.
    this.gerstner.mesh.alpha = 0.6

    this.gerstner.mesh.x = -this.width * 0.2
    this.gerstner.mesh.y = this.horizon - seaHeight * 0.1
    this.gerstnerWaves = createDefaultWaveSpectrum(this.swell)

    // Replace fallback bands with gerstner mesh
    for (const band of this.bands) {
      this.container.removeChild(band.sprite)
    }
    this.container.addChildAt(this.gerstner.mesh, 1) // After body
  }

  resize(width: number, height: number, waterTexture?: Texture): void {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)
    this.horizon = this.height * 0.62
    this.layout()

    if (this.useGerstner && waterTexture && !this.gerstner) {
      this.initGerstnerMesh(waterTexture)
    }

    // Resize fallback bands
    const seaHeight = Math.max(1, this.height - this.horizon)
    for (const band of this.bands) {
      const h = seaHeight * (0.14 + band.depth * 0.22)
      band.sprite.x = -this.width * 0.2
      band.sprite.y = this.horizon + seaHeight * band.depth * 0.7
      band.sprite.width = this.width * 1.4
      band.sprite.height = h
    }

    // Resize normal maps
    this.normalMap1.x = this.width * 0.5
    this.normalMap1.y = this.horizon + seaHeight * 0.5
    this.normalMap1.width = this.width * 1.5
    this.normalMap1.height = seaHeight * 1.5

    this.normalMap2.x = this.width * 0.5
    this.normalMap2.y = this.horizon + seaHeight * 0.5
    this.normalMap2.width = this.width * 1.5
    this.normalMap2.height = seaHeight * 1.5
  }

  /** Set where the horizon sits, as a fraction of the stage height. */
  setHorizon(fraction: number): void {
    this.horizon = this.height * clamp(fraction, 0.1, 0.95)
    this.layout()
  }

  setPalette(palette: OceanPalette): void {
    this.palette = palette
    this.layout()
  }

  /**
   * Where the sun is, and how hard it strikes the water.
   * The glint column follows the sun across the day; a storm flattens it.
   */
  setGlint(sunX: number, strength: number): void {
    this.sunX = clamp(sunX, 0, 1)
    this.sunStrength = clamp(strength, 0, 1)
  }

  /**
   * Use a different displacement map.
   * A storm needs a rougher map than a calm morning.
   */
  setDisplacement(texture: Texture): void {
    this.normalMap1.texture = texture
  }

  /**
   * How big the sea is running, 0 (calm) to 3 (a bora).
   * Sets wave height, displacement amount, and foam.
   */
  setSwell(swell: number): void {
    this.swell = clamp(swell, 0, 3)
    this.foamStrength = clamp(swell / 3, 0, 1)
    this.gerstnerWaves = createDefaultWaveSpectrum(this.swell)
  }

  get currentSwell(): number {
    return this.swell
  }

  update(dtMs: number): void {
    const dt = dtMs / 1000
    this.time += dt

    const speed = lerp(8, 52, this.swell / 3)
    this.scroll += speed * dt

    const reduced = respectsReducedMotion()
    const seaHeight = Math.max(1, this.height - this.horizon)

    if (this.useGerstner && this.gerstner) {
      this.gerstner.update(this.gerstnerWaves, this.time, this.scroll)
    } else {
      // Fallback: animate crest bands
      for (const band of this.bands) {
        band.sprite.tilePosition.x = this.scroll * band.speed
        band.sprite.tilePosition.y = Math.sin(this.time * 0.7 + band.depth * 4) * (1.5 + this.swell)
        band.sprite.alpha = lerp(0.34, 0.74, this.swell / 3) * (1.25 - band.depth * 0.35)
      }
    }

    // Feather under horizon
    this.feather.alpha = 0.9 + Math.sin(this.time * 0.8) * 0.1

    // Animate glint
    const glintStrength = this.sunStrength * (1 - this.swell / 6)
    if (glintStrength > 0.02) {
      const columnWidth = Math.max(48, this.width * 0.2)
      this.glint.tilePosition.y = (reduced ? 0 : this.time * 12) % GLINT_TEXTURE_SIZE
      this.glint.alpha = glintStrength * (reduced ? 1 : 0.6 + 0.4 * Math.sin(this.time * 2.1))
      this.glint.tint = this.palette.glint
      this.glint.x = this.sunX * this.width - columnWidth * 0.5
      this.glint.y = this.horizon
      this.glint.width = columnWidth
      this.glint.height = seaHeight
      this.glint.tileScale.set(columnWidth / GLINT_TEXTURE_SIZE, seaHeight / GLINT_TEXTURE_SIZE)
    } else {
      this.glint.alpha = 0
    }

    // Animate normal maps (two layers at different speeds)
    this.normalMap1.x = ((this.scroll * 0.4) % 256) + this.width * 0.5
    this.normalMap1.y = ((this.time * 4) % 256) + this.horizon + seaHeight * 0.5
    this.normalMap1.rotation = this.time * 0.02

    this.normalMap2.x = ((this.scroll * 0.7) % 256) + this.width * 0.5
    this.normalMap2.y = ((this.time * 8) % 256) + this.horizon + seaHeight * 0.5
    this.normalMap2.rotation = -this.time * 0.03

    // Blend normal maps for displacement (simple approach: use first, modulate scale)
    const baseDisp = lerp(2, 26, this.swell / 3)
    this.displacement.scale.set(baseDisp, baseDisp * 0.6)

    // Foam at horizon
    this.foam.clear()
    this.foam
      .rect(0, this.horizon - 2, this.width, 3)
      .fill({ color: this.palette.crest, alpha: 0.16 * (1 + this.foamStrength) })
      .rect(0, this.horizon - 1, this.width, 1)
      .fill({ color: 0xffffff, alpha: 0.12 * (1 + this.foamStrength) })
  }

  /** The y coordinate of the waterline, in stage pixels. */
  get waterline(): number {
    return this.horizon
  }

  /** Get breaking crest positions for foam particle spawning */
  getBreakingPositions(): { x: number; y: number }[] {
    if (!this.useGerstner || !this.gerstner) return []

    const local = this.gerstner.breakingPositions(this.gerstnerWaves, this.time, 0.6, this.scroll)
    const offsetX = this.gerstner.mesh.x
    const offsetY = this.gerstner.mesh.y

    return local.map((point) => ({ x: point.x + offsetX, y: point.y + offsetY }))
  }

  /** Get the displacement filter for the scene to apply */
  getDisplacementFilter(): DisplacementFilter {
    return this.displacement
  }

  /**
   * Get the key pose state at a given progress (0-1).
   * Used for reduced motion to snap to final state without animating.
   */
  getKeyPose(_progress: number): {
    swell: number
    glintAlpha: number
    normalMap1Pos: { x: number; y: number; rotation: number }
    normalMap2Pos: { x: number; y: number; rotation: number }
  } {
    const seaHeight = Math.max(1, this.height - this.horizon)
    const glintStrength = this.sunStrength * (1 - this.swell / 6)

    return {
      swell: this.swell,
      glintAlpha: glintStrength > 0.02 ? glintStrength * 0.6 : 0,
      normalMap1Pos: {
        x: this.width * 0.5,
        y: this.horizon + seaHeight * 0.5,
        rotation: 0,
      },
      normalMap2Pos: {
        x: this.width * 0.5,
        y: this.horizon + seaHeight * 0.5,
        rotation: 0,
      },
    }
  }

  /**
   * Destroy all resources to prevent memory leaks.
   */
  destroy(): void {
    // Destroy Gerstner mesh
    this.gerstner?.destroy()
    this.gerstner = null
    this.gerstnerWaves = []

    // Destroy fallback bands
    for (const band of this.bands) {
      band.sprite.destroy()
    }
    this.bands.length = 0

    // Destroy glint
    this.glint.destroy()

    // Destroy graphics
    this.body.destroy()
    this.feather.destroy()
    this.foam.destroy()

    // Destroy normal maps
    this.normalMap1.destroy()
    this.normalMap2.destroy()

    // Destroy displacement filter
    this.displacement.destroy()

    // Destroy container
    this.container.destroy({ children: true })
  }

  private layout(): void {
    const seaHeight = Math.max(1, this.height - this.horizon)

    // Water body gradient
    const gradient = new FillGradient({
      type: 'linear',
      start: { x: 0, y: this.horizon },
      end: { x: 0, y: this.height },
      textureSpace: 'global',
    })
    gradient.addColorStop(0, this.palette.mirror)
    gradient.addColorStop(0.22, this.palette.shallow)
    gradient.addColorStop(1, this.palette.deep)

    this.body.clear()
    this.body.rect(0, this.horizon, this.width, seaHeight).fill(gradient)

    // Feather at horizon
    this.feather.clear()
    const band = Math.max(4, seaHeight * 0.09)
    for (let i = 0; i < 16; i++) {
      const t = i / 16
      const y = this.horizon + band * t
      const h = band / 16 + 1
      this.feather
        .rect(0, y, this.width, h)
        .fill({ color: this.palette.surface, alpha: (1 - t) * 0.34 })
    }

    // Fallback crest bands layout
    for (const band of this.bands) {
      const h = seaHeight * (0.14 + band.depth * 0.22)
      band.sprite.x = -this.width * 0.2
      band.sprite.y = this.horizon + seaHeight * band.depth * 0.7
      band.sprite.width = this.width * 1.4
      band.sprite.height = h
      band.sprite.tileScale.set(band.scale * (1 + this.swell * 0.16))
      band.sprite.tint = this.palette.crest
    }
  }
}
