/**
 * Storm rain for the Cartapesta sea set.
 *
 * A stepped curtain of streaks over the water: every drop falls on the 12fps
 * stop-motion grid and wraps around the table volume, and the whole system
 * fades in as the sortie tension builds into a squall.
 */

import * as THREE from 'three'

const RAIN_COUNT = 620
const STREAK = 0.2
const SLANT = 0.05
const CEILING = 3.4
const FLOOR = 0.05
const SPAN_X = 4.9
const SPAN_Z = 3.3
const GRAVITY = 5.5

/** Tension above which the sky opens; full curtain at max tension. */
export function stormIntensity(tension: number): number {
  return Math.max(0, Math.min((tension - 3.4) / 6.6, 1))
}

/** Deterministic PRNG so the curtain is identical on every build. */
function mulberry32(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function makeRain(): THREE.LineSegments {
  const rand = mulberry32(0x5ea)
  const positions = new Float32Array(RAIN_COUNT * 6)
  const xs = new Float32Array(RAIN_COUNT)
  const zs = new Float32Array(RAIN_COUNT)
  const heights = new Float32Array(RAIN_COUNT)
  const speeds = new Float32Array(RAIN_COUNT)

  for (let i = 0; i < RAIN_COUNT; i++) {
    xs[i] = (rand() * 2 - 1) * SPAN_X
    zs[i] = (rand() * 2 - 1) * SPAN_Z
    heights[i] = FLOOR + rand() * (CEILING - FLOOR)
    speeds[i] = 0.55 + rand() * 0.5
    writeDrop(positions, i, xs[i]!, zs[i]!, heights[i]!)
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))

  const mat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#aebfcb'),
    transparent: true,
    opacity: 0,
    depthWrite: false,
  })

  const rain = new THREE.LineSegments(geo, mat)
  rain.name = 'cartapesta-rain'
  rain.visible = false
  rain.userData.rainXs = xs
  rain.userData.rainZs = zs
  rain.userData.rainHeights = heights
  rain.userData.rainSpeeds = speeds
  return rain
}

function writeDrop(positions: Float32Array, i: number, x: number, z: number, y: number): void {
  const base = i * 6
  positions[base] = x
  positions[base + 1] = y
  positions[base + 2] = z
  positions[base + 3] = x - SLANT
  positions[base + 4] = y - STREAK
  positions[base + 5] = z - SLANT * 0.5
}

export function isRain(object: THREE.Object3D): object is THREE.LineSegments {
  return object.name === 'cartapesta-rain'
}

/** Advance every drop from its base height; `intensity` fades the curtain. */
export function updateRain(rain: THREE.LineSegments, steppedTime: number, intensity: number): void {
  const strength = Math.max(0, Math.min(intensity, 1))
  const mat = rain.material as THREE.LineBasicMaterial

  rain.visible = strength > 0.02
  mat.opacity = strength * 0.6
  if (!rain.visible) {
    return
  }

  const heights = rain.userData.rainHeights as Float32Array
  const speeds = rain.userData.rainSpeeds as Float32Array
  const attr = rain.geometry.getAttribute('position') as THREE.BufferAttribute
  const array = attr.array as Float32Array
  const span = CEILING - FLOOR

  for (let i = 0; i < speeds.length; i++) {
    const fall = speeds[i]! * GRAVITY * steppedTime
    const y = FLOOR + ((((heights[i]! + fall - FLOOR) % span) + span) % span)

    const base = i * 6
    array[base + 1] = y
    array[base + 4] = y - STREAK
  }

  attr.needsUpdate = true
}
