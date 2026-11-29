/**
 * Procedural Cartapesta Bragozzo ("Teresina").
 *
 * Replaces the boxy kitbash boat with a lofted, curved-sheer Adriatic hull,
 * ribs, keel, rudder, deck cabin, twin lugsails with live SailDesign texture,
 * and optional engine exhaust. Exposes an update handle so live state changes
 * (sail trim, tack heading, condition, sail edits) mutate in place.
 */

import * as THREE from 'three'
import type { BoatState, SailDesign, SailTrim, SortieState, TackHeading } from '../core/types.js'
import type { PaperPalette } from './tokens.js'
import * as M from './materials.js'
import { buildSailTexture, sailColorHex } from './sailTexture.js'

export interface BragozzoHandle {
  group: THREE.Group
  update(boat?: BoatState, sail?: SailDesign, sortie?: SortieState): void
  dispose(): void
}

const TRIM_SCALE: Record<SailTrim, number> = {
  reefed: 0.55,
  balanced: 0.82,
  full: 1.0,
}

const TACK_ANGLE: Record<TackHeading, number> = {
  bow: 0.52,
  beam: 0.15,
  quarter: -0.35,
}

function buildHullGeometry(): THREE.BufferGeometry {
  const stations = 9
  const ringPts = 7
  const positions: number[] = []
  const indices: number[] = []

  // Cross-sections from stern (z = -1.15) to stem/bow (z = +1.25).
  for (let i = 0; i < stations; i++) {
    const t = i / (stations - 1)
    const z = -1.15 + t * 2.4
    const beam = Math.sin(Math.pow(t, 0.72) * Math.PI) * 0.52 + 0.06
    const sheer = 0.24 + Math.pow(Math.abs(t - 0.5) * 2, 2) * 0.14
    const keelY = -0.18 + Math.pow(Math.abs(t - 0.5) * 2, 2.5) * 0.1

    const profile: [number, number][] = [
      [-beam, sheer],
      [-beam * 0.85, sheer * 0.25],
      [-beam * 0.45, keelY + 0.04],
      [0, keelY],
      [beam * 0.45, keelY + 0.04],
      [beam * 0.85, sheer * 0.25],
      [beam, sheer],
    ]

    for (const [x, y] of profile) {
      positions.push(x, y, z)
    }
  }

  for (let i = 0; i < stations - 1; i++) {
    for (let j = 0; j < ringPts - 1; j++) {
      const a = i * ringPts + j
      const b = a + 1
      const c = (i + 1) * ringPts + j
      const d = c + 1

      indices.push(a, c, b)
      indices.push(b, c, d)
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()

  return geo
}

function makeSailMesh(width: number, height: number, mat: THREE.Material): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, height, 6, 4)
  const pos = geo.attributes.position as THREE.BufferAttribute

  // Give the sail a gentle windward belly.
  for (let i = 0; i < pos.count; i++) {
    const u = (pos.getX(i) / width) + 0.5
    const v = (pos.getY(i) / height) + 0.5
    const belly = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.14
    pos.setZ(i, belly)
  }

  geo.computeVertexNormals()
  const mesh = new THREE.Mesh(geo, mat)
  mesh.castShadow = true

  return mesh
}

function tagInteract(obj: THREE.Object3D, interactId: string): void {
  obj.userData.interactId = interactId
  obj.traverse((child) => {
    child.userData.interactId = interactId
  })
}

export function createBragozzo(p: PaperPalette): BragozzoHandle {
  const group = new THREE.Group()
  group.name = 'cartapesta-bragozzo'

  const hullMat = M.clay(p.hull)
  hullMat.side = THREE.DoubleSide

  const trimMat = M.clay(p.accent)
  const deckMat = M.paper('#D9C7A3')
  const inkMat = M.clay(p.ink)

  // Hull shell
  const hull = new THREE.Mesh(buildHullGeometry(), hullMat)
  hull.castShadow = true
  hull.receiveShadow = true
  tagInteract(hull, 'boat:hull')
  group.add(hull)

  // Deck inlay
  const deckGeo = new THREE.BoxGeometry(0.76, 0.04, 1.85)
  const deck = new THREE.Mesh(deckGeo, deckMat)
  deck.position.set(0, 0.22, 0.02)
  deck.receiveShadow = true
  tagInteract(deck, 'boat:hull')
  group.add(deck)

  // Keel & rudder
  const keel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 2.05), inkMat)
  keel.position.set(0, -0.2, 0.02)
  group.add(keel)

  const rudder = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.28), trimMat)
  rudder.position.set(0, -0.02, -1.24)
  rudder.castShadow = true
  group.add(rudder)

  // Hold hatch & cabin
  const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.52), trimMat)
  hatch.position.set(0, 0.29, -0.35)
  hatch.castShadow = true
  tagInteract(hatch, 'boat:gear')
  group.add(hatch)

  // Engine exhaust stack (toggled when engine is installed)
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.38, 8), inkMat)
  exhaust.position.set(0.18, 0.42, -0.68)
  exhaust.visible = false
  group.add(exhaust)

  // Mainmast & rig pivot (rotates with tack heading)
  const rigPivot = new THREE.Group()
  rigPivot.position.set(0, 0.24, 0.15)
  group.add(rigPivot)

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 2.15, 8), inkMat)
  mast.position.y = 1.07
  mast.castShadow = true
  rigPivot.add(mast)

  const sailMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(p.accent),
    roughness: 0.9,
    metalness: 0,
    side: THREE.DoubleSide,
  })

  const sailGroup = new THREE.Group()
  sailGroup.position.set(0, 1.28, 0)
  rigPivot.add(sailGroup)

  const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 1.35, 6), inkMat)
  yard.rotation.z = Math.PI / 2 - 0.18
  yard.position.y = 0.56
  sailGroup.add(yard)

  const mainsail = makeSailMesh(1.18, 1.12, sailMat)
  mainsail.rotation.y = Math.PI / 2
  tagInteract(mainsail, 'boat:sail')
  sailGroup.add(mainsail)

  // Foremast & smaller foresail
  const forePivot = new THREE.Group()
  forePivot.position.set(0, 0.24, 0.85)
  group.add(forePivot)

  const foremast = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 1.35, 8), inkMat)
  foremast.position.y = 0.67
  foremast.castShadow = true
  forePivot.add(foremast)

  const foresail = makeSailMesh(0.72, 0.72, sailMat)
  foresail.position.set(0, 0.76, 0)
  foresail.rotation.y = Math.PI / 2
  tagInteract(foresail, 'boat:sail')
  forePivot.add(foresail)

  let currentTex: THREE.CanvasTexture | null = null
  let lastSailKey = ''

  const applySailDesign = (design: SailDesign): void => {
    const key = JSON.stringify(design)
    if (key === lastSailKey) {
      return
    }

    lastSailKey = key
    const nextTex = buildSailTexture(design)

    if (currentTex) {
      currentTex.dispose()
      currentTex = null
    }

    if (nextTex) {
      currentTex = nextTex
      sailMat.map = nextTex
      sailMat.color.set('#ffffff')
    } else {
      sailMat.map = null
      sailMat.color.set(sailColorHex(design.baseColor))
    }

    sailMat.needsUpdate = true
  }

  const update = (boat?: BoatState, sail?: SailDesign, sortie?: SortieState): void => {
    if (boat) {
      exhaust.visible = Boolean(boat.hasEngine)

      // Darken hull slightly as condition drops below 60.
      const hullCond = Math.max(0, Math.min(100, boat.condition.hull))
      const wear = 0.72 + (hullCond / 100) * 0.28
      hullMat.color.set(p.hull).multiplyScalar(wear)
    }

    if (sail) {
      applySailDesign(sail)
    }

    const trim: SailTrim = sortie?.sailTrim ?? 'balanced'
    const tack: TackHeading = sortie?.tackHeading ?? 'beam'

    const scaleY = TRIM_SCALE[trim] ?? 0.82
    sailGroup.scale.y = scaleY
    foresail.scale.y = scaleY

    const yaw = TACK_ANGLE[tack] ?? 0.15
    rigPivot.rotation.y = yaw
    forePivot.rotation.y = yaw * 0.85
  }

  const dispose = (): void => {
    if (currentTex) {
      currentTex.dispose()
      currentTex = null
    }
  }

  return { group, update, dispose }
}
