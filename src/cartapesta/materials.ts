/**
 * Material recipes for the paper-and-clay look.
 *
 * Everything is a low-cost MeshStandardMaterial with a matte finish and flat
 * shading. No textures are loaded: the "paper fiber" and "clay fingerprint"
 * read comes from geometry facets and the grain post-overlay in CSS.
 */

import * as THREE from 'three'

export function paper(color: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: 0.92,
    metalness: 0,
    flatShading: true,
  })
}

export function clay(color: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: 0.85,
    metalness: 0,
    flatShading: true,
  })
}

export function water(color: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: 0.55,
    metalness: 0.05,
    transparent: true,
    opacity: 0.94,
    flatShading: true,
  })
}

export function brass(color = '#C8902E'): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: 0.35,
    metalness: 0.9,
    flatShading: true,
  })
}

export function glow(color: string, intensity = 1): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    emissive: new THREE.Color(color),
    emissiveIntensity: intensity,
    roughness: 1,
    metalness: 0,
  })
}
