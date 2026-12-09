/**
 * Material recipes for the handcrafted Cartapesta diorama.
 *
 * Uses cached procedural CanvasTextures (paper fiber, wood grain, clay/terracotta)
 * with bump maps and smooth PBR shading so surfaces catch directional and IBL
 * light with real tactile depth instead of flat untextured polygons.
 */

import * as THREE from 'three'

const TEX_SIZE = 128
const texCache = new Map<string, THREE.CanvasTexture>()

function makeCanvas(size = TEX_SIZE): HTMLCanvasElement | null {
  if (typeof document === 'undefined') {
    return null
  }
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  return canvas
}

/** Deterministic pseudo-random in [0, 1) for texture synthesis. */
function hash2d(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453
  return n - Math.floor(n)
}

function getPaperBump(): THREE.CanvasTexture | null {
  const key = 'bump:paper'
  const cached = texCache.get(key)
  if (cached) {
    return cached
  }

  const canvas = makeCanvas()
  if (!canvas) {
    return null
  }
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return null
  }

  const img = ctx.createImageData(TEX_SIZE, TEX_SIZE)
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const idx = (y * TEX_SIZE + x) * 4
      const grain = hash2d(x, y, 1) * 28
      const fiber = Math.sin((x + y * 0.6) * 0.35) * 10 + Math.cos((y - x * 0.4) * 0.25) * 8
      const v = Math.max(0, Math.min(255, Math.round(128 + grain - 14 + fiber)))
      img.data[idx] = v
      img.data[idx + 1] = v
      img.data[idx + 2] = v
      img.data[idx + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(2, 2)
  texCache.set(key, tex)
  return tex
}

function getWoodBump(): THREE.CanvasTexture | null {
  const key = 'bump:wood'
  const cached = texCache.get(key)
  if (cached) {
    return cached
  }

  const canvas = makeCanvas()
  if (!canvas) {
    return null
  }
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return null
  }

  const img = ctx.createImageData(TEX_SIZE, TEX_SIZE)
  for (let y = 0; y < TEX_SIZE; y++) {
    const plankSeam = y % 32 === 0 ? -48 : 0
    for (let x = 0; x < TEX_SIZE; x++) {
      const idx = (y * TEX_SIZE + x) * 4
      const grain = Math.sin(y * 0.55 + Math.sin(x * 0.08) * 3.0) * 22
      const noise = (hash2d(x, y, 7) - 0.5) * 16
      const v = Math.max(0, Math.min(255, Math.round(128 + grain + noise + plankSeam)))
      img.data[idx] = v
      img.data[idx + 1] = v
      img.data[idx + 2] = v
      img.data[idx + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(2, 2)
  texCache.set(key, tex)
  return tex
}

export function paper(color: string): THREE.MeshStandardMaterial {
  const bump = getPaperBump()
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: 0.88,
    metalness: 0.02,
    bumpMap: bump,
    bumpScale: 0.014,
  })
}

export function clay(color: string): THREE.MeshStandardMaterial {
  const bump = getPaperBump()
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: 0.72,
    metalness: 0.04,
    bumpMap: bump,
    bumpScale: 0.018,
  })
}

export function wood(color: string): THREE.MeshStandardMaterial {
  const bump = getWoodBump()
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: 0.76,
    metalness: 0.03,
    bumpMap: bump,
    bumpScale: 0.025,
  })
}

export function water(color: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: 0.25,
    metalness: 0.12,
    transparent: true,
    opacity: 0.92,
  })
}

/** Varnished hull wood: clearcoat over grain so the bragozzo reads as painted. */
export function varnish(color: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.6,
    clearcoatRoughness: 0.18,
    bumpMap: getWoodBump(),
    bumpScale: 0.02,
  })
}

/** Glazed window pane: high clearcoat, faint tint, reads as old glass. */
export function glass(color: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.08,
    metalness: 0,
    transparent: true,
    opacity: 0.5,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.4,
  })
}

/** Iridescent fish skin: sheen rim over clay, like wet scales. */
export function fishSkin(color: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.45,
    metalness: 0.05,
    sheen: 0.5,
    sheenColor: new THREE.Color('#ffd9a0'),
    sheenRoughness: 0.4,
    bumpMap: getPaperBump(),
    bumpScale: 0.012,
  })
}

export function brass(color = '#C8902E'): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: 0.28,
    metalness: 0.88,
  })
}

export function glow(color: string, intensity = 1): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    emissive: new THREE.Color(color),
    emissiveIntensity: intensity,
    roughness: 0.5,
    metalness: 0,
  })
}
