/**
 * Gerstner wave surface.
 *
 * Gerstner waves are trochoidal: the water particles move in circles, so the
 * crests come to a point and the troughs stay flat. That is the difference
 * between water and a row of sine waves, and it is what the open sea is made
 * of.
 *
 * The surface is a subdivided plane whose vertices are pushed along the wave
 * sum every frame. Doing it on the CPU keeps the whole thing on PixiJS'
 * own drawing path — the mesh is drawn by the built-in mesh shader, so there
 * is no custom GLSL to keep in step with the renderer.
 */

import { Mesh, PlaneGeometry, type Texture } from 'pixi.js'

/** Gravity, in the units the wave lengths are given in. */
const GRAVITY = 9.81
const TWO_PI = Math.PI * 2

/** How many wave octaves the surface sums. */
const MAX_WAVES = 5

export interface GerstnerWave {
  /** Wave amplitude (height) */
  amplitude: number
  /** Wavelength in world units */
  wavelength: number
  /** Direction vector (normalized) */
  direction: { x: number; y: number }
  /** Phase offset in radians */
  phase: number
  /** Steepness factor (0-1, higher = sharper crests) */
  steepness: number
}

export interface GerstnerSurfaceOptions {
  width: number
  height: number
  segmentsX: number
  segmentsY: number
  texture: Texture
  /** How many times the texture repeats across the surface. */
  repeatX?: number
  repeatY?: number
}

/** Default wave spectrum for Adriatic swell + wind chop */
export function createDefaultWaveSpectrum(swell: number): GerstnerWave[] {
  const baseAmplitude = 0.5 + swell * 1.5
  const baseWavelength = 120 - swell * 20

  return [
    {
      amplitude: baseAmplitude * 1.2,
      wavelength: baseWavelength * 1.5,
      direction: { x: 0.95, y: 0.31 },
      phase: 0,
      steepness: 0.35,
    },
    {
      amplitude: baseAmplitude * 0.7,
      wavelength: baseWavelength * 0.8,
      direction: { x: 0.7, y: 0.71 },
      phase: Math.PI * 0.3,
      steepness: 0.28,
    },
    {
      amplitude: baseAmplitude * 0.35,
      wavelength: baseWavelength * 0.25,
      direction: { x: 1, y: 0 },
      phase: Math.PI * 0.7,
      steepness: 0.45,
    },
    {
      amplitude: baseAmplitude * 0.25,
      wavelength: baseWavelength * 0.18,
      direction: { x: 0.3, y: 0.95 },
      phase: Math.PI * 1.2,
      steepness: 0.4,
    },
    {
      amplitude: baseAmplitude * 0.12,
      wavelength: baseWavelength * 0.08,
      direction: { x: 0.6, y: 0.8 },
      phase: Math.PI * 1.8,
      steepness: 0.3,
    },
  ]
}

/** The horizontal and vertical push one wave gives a point. */
function waveOffset(
  wave: GerstnerWave,
  x: number,
  y: number,
  time: number,
  scroll: number,
): { dx: number; dy: number } {
  const k = TWO_PI / wave.wavelength
  const speed = Math.sqrt(GRAVITY / k)
  const f = k * (wave.direction.x * (x + scroll) + wave.direction.y * y - speed * time + wave.phase)
  const steep = Math.min(wave.steepness / (k * wave.amplitude + 0.001), 0.99)

  return {
    dx: wave.direction.x * steep * wave.amplitude * Math.sin(f),
    dy: wave.amplitude * Math.cos(f),
  }
}

/** How close a point is to breaking: the horizontal speed against the phase speed. */
function breakingRatio(
  wave: GerstnerWave,
  x: number,
  y: number,
  time: number,
  scroll: number,
): number {
  const k = TWO_PI / wave.wavelength
  const speed = Math.sqrt(GRAVITY / k)
  const f = k * (wave.direction.x * (x + scroll) + wave.direction.y * y - speed * time + wave.phase)
  const steep = Math.min(wave.steepness / (k * wave.amplitude + 0.001), 0.99)
  const horizontal = wave.amplitude * speed * k * steep * Math.cos(f)

  return Math.abs(horizontal) / (speed + 0.001)
}

export class GerstnerSurface {
  readonly mesh: Mesh

  /** The undisplaced positions, so every frame starts from the same plane. */
  private readonly base: Float32Array
  private readonly positions: Float32Array
  /** The undisplaced texture coordinates. */
  private readonly baseUvs: Float32Array
  private readonly uvs: Float32Array
  /** How wide one tile of the texture is, in surface units. */
  private readonly tileWidth: number

  constructor(options: GerstnerSurfaceOptions) {
    // MeshPlane sizes itself from the texture, which would leave the surface
    // as small as the drawing on it. PlaneGeometry takes the size we mean.
    const geometry = new PlaneGeometry({
      width: options.width,
      height: options.height,
      verticesX: options.segmentsX,
      verticesY: options.segmentsY,
    })

    this.mesh = new Mesh({ geometry, texture: options.texture })

    const repeatX = options.repeatX ?? 1
    const repeatY = options.repeatY ?? 1
    this.tileWidth = options.width / repeatX

    const uvBuffer = this.mesh.geometry.getBuffer('aUV')
    this.uvs = (uvBuffer?.data as Float32Array) ?? new Float32Array(0)
    this.baseUvs = new Float32Array(this.uvs)
    for (let i = 0; i < this.uvs.length; i += 2) {
      this.baseUvs[i] = this.baseUvs[i]! * repeatX
      this.baseUvs[i + 1] = this.baseUvs[i + 1]! * repeatY
    }
    uvBuffer?.update()

    const positionBuffer = this.mesh.geometry.getBuffer('aPosition')
    this.positions = (positionBuffer?.data as Float32Array) ?? new Float32Array(0)
    this.base = new Float32Array(this.positions)
  }

  /** Push every vertex along the wave sum. */
  update(waves: GerstnerWave[], time: number, scroll = 0): void {
    if (this.positions.length === 0) return

    const count = Math.min(waves.length, MAX_WAVES)
    const positions = this.positions
    const base = this.base

    for (let i = 0; i < positions.length; i += 2) {
      const x = base[i]!
      const y = base[i + 1]!

      let dx = 0
      let dy = 0
      for (let w = 0; w < count; w++) {
        const offset = waveOffset(waves[w]!, x, y, time, scroll)
        dx += offset.dx
        dy += offset.dy
      }

      positions[i] = x + dx
      positions[i + 1] = y + dy
    }

    this.mesh.geometry.getBuffer('aPosition')?.update()

    // The drawing on the water travels with the waves, not under them. The
    // shift stays inside one tile: the texture repeats anyway, and a shift
    // that grows for hours would lose its precision.
    const shift = (scroll / Math.max(1, this.tileWidth)) % 1
    for (let i = 0; i < this.uvs.length; i += 2) {
      this.uvs[i] = this.baseUvs[i]! + shift
      this.uvs[i + 1] = this.baseUvs[i + 1]!
    }
    this.mesh.geometry.getBuffer('aUV')?.update()
  }

  /**
   * Where the crests are breaking, in the surface's own coordinates.
   * The foam field spawns its particles there.
   */
  breakingPositions(
    waves: GerstnerWave[],
    time: number,
    threshold: number,
    scroll = 0,
    step = 6,
  ): { x: number; y: number }[] {
    const positions: { x: number; y: number }[] = []
    if (this.base.length === 0) return positions

    const count = Math.min(waves.length, MAX_WAVES)
    for (let i = 0; i < this.base.length; i += 2 * step) {
      const x = this.base[i]!
      const y = this.base[i + 1]!

      let ratio = 0
      for (let w = 0; w < count; w++) {
        ratio = Math.max(ratio, breakingRatio(waves[w]!, x, y, time, scroll))
      }

      if (ratio > threshold) {
        positions.push({ x, y })
      }
    }

    return positions
  }

  destroy(): void {
    this.mesh.destroy()
  }
}
