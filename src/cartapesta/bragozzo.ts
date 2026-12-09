/**
 * Procedural Cartapesta Bragozzo ("Teresina").
 *
 * High-resolution lofted Adriatic hull with planked deck, gunwale rails,
 * curved stempost, cabin with brass portholes and lantern, coiled fishing net,
 * twin lugsails with live SailDesign texture, yards, and rigging stays.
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

function hullBeamAt(t: number): number {
  return Math.sin(Math.pow(t, 0.72) * Math.PI) * 0.54 + 0.05
}

function hullSheerAt(t: number): number {
  return 0.24 + Math.pow(Math.abs(t - 0.48) * 2, 2.1) * 0.16
}

function buildHullGeometry(): THREE.BufferGeometry {
  const stations = 18
  const ringPts = 11
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  // Cross-sections from stern (z = -1.2) to bow (z = +1.3).
  for (let i = 0; i < stations; i++) {
    const t = i / (stations - 1)
    const z = -1.2 + t * 2.5
    const beam = hullBeamAt(t)
    const sheer = hullSheerAt(t)
    const keelY = -0.19 + Math.pow(Math.abs(t - 0.5) * 2, 2.4) * 0.11

    const profile: [number, number][] = [
      [-beam, sheer],
      [-beam * 0.96, sheer * 0.62],
      [-beam * 0.84, sheer * 0.22],
      [-beam * 0.62, keelY + 0.09],
      [-beam * 0.32, keelY + 0.02],
      [0, keelY],
      [beam * 0.32, keelY + 0.02],
      [beam * 0.62, keelY + 0.09],
      [beam * 0.84, sheer * 0.22],
      [beam * 0.96, sheer * 0.62],
      [beam, sheer],
    ]

    for (let j = 0; j < ringPts; j++) {
      const [x, y] = profile[j]!
      positions.push(x, y, z)
      uvs.push(t * 2.0, j / (ringPts - 1))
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
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()

  return geo
}

function buildDeckGeometry(): THREE.BufferGeometry {
  const stations = 16
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  for (let i = 0; i < stations; i++) {
    const t = 0.05 + (i / (stations - 1)) * 0.9
    const z = -1.2 + t * 2.5
    const beam = hullBeamAt(t) * 0.9
    const y = hullSheerAt(t) - 0.035

    positions.push(-beam, y, z, 0, y + 0.02, z, beam, y, z)
    uvs.push(0, t * 2.5, 0.5, t * 2.5, 1, t * 2.5)
  }

  for (let i = 0; i < stations - 1; i++) {
    const a = i * 3
    const b = a + 1
    const c = a + 2
    const d = (i + 1) * 3
    const e = d + 1
    const f = d + 2

    indices.push(a, b, d, b, e, d)
    indices.push(b, c, e, c, f, e)
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function buildGunwaleRail(side: -1 | 1, mat: THREE.Material): THREE.Mesh {
  const pts: THREE.Vector3[] = []
  for (let i = 0; i <= 14; i++) {
    const t = 0.04 + (i / 14) * 0.92
    const z = -1.2 + t * 2.5
    const x = side * hullBeamAt(t) * 0.98
    const y = hullSheerAt(t) + 0.02
    pts.push(new THREE.Vector3(x, y, z))
  }
  const curve = new THREE.CatmullRomCurve3(pts)
  const geo = new THREE.TubeGeometry(curve, 20, 0.022, 6, false)
  const mesh = new THREE.Mesh(geo, mat)
  mesh.castShadow = true
  return mesh
}

function makeStay(from: THREE.Vector3, to: THREE.Vector3, mat: THREE.Material): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(to, from)
  const len = dir.length()
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, len, 5), mat)
  mesh.position.copy(from).add(to).multiplyScalar(0.5)
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())
  return mesh
}

function makeSailMesh(width: number, height: number, mat: THREE.Material): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, height, 14, 10)
  const pos = geo.attributes.position as THREE.BufferAttribute

  // Natural windward belly + slight luff taper.
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) / width + 0.5
    const v = pos.getY(i) / height + 0.5
    const belly = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.16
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

  const hullMat = M.varnish(p.hull)
  hullMat.side = THREE.DoubleSide

  const trimMat = M.wood(p.accent)
  const deckMat = M.wood('#C9B189')
  const inkMat = M.wood(p.ink)
  const brassMat = M.brass()
  const ropeMat = M.paper('#B8A582')

  // Hull shell + fitted planked deck + gunwale rails
  const hull = new THREE.Mesh(buildHullGeometry(), hullMat)
  hull.castShadow = true
  hull.receiveShadow = true
  tagInteract(hull, 'boat:hull')
  group.add(hull)

  const deck = new THREE.Mesh(buildDeckGeometry(), deckMat)
  deck.receiveShadow = true
  tagInteract(deck, 'boat:hull')
  group.add(deck)

  group.add(buildGunwaleRail(-1, trimMat))
  group.add(buildGunwaleRail(1, trimMat))

  // Curved stempost (asta di prua) at the bow
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.05, 1.24),
    new THREE.Vector3(0, 0.25, 1.32),
    new THREE.Vector3(0, 0.52, 1.36),
  ])
  const stempost = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 10, 0.03, 6, false), trimMat)
  stempost.castShadow = true
  group.add(stempost)

  // Keel & sculpted rudder with tiller
  const keel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 2.2), inkMat)
  keel.position.set(0, -0.21, 0.03)
  group.add(keel)

  const rudderGroup = new THREE.Group()
  rudderGroup.position.set(0, 0.04, -1.24)
  const rudderBlade = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.36, 0.26), trimMat)
  rudderBlade.position.set(0, -0.06, -0.1)
  rudderBlade.castShadow = true
  rudderGroup.add(rudderBlade)

  const tiller = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.36, 6), inkMat)
  tiller.rotation.x = Math.PI / 2 - 0.12
  tiller.position.set(0, 0.24, 0.1)
  rudderGroup.add(tiller)
  group.add(rudderGroup)

  // Cabin with arched roof, brass portholes, and stern lantern
  const cabin = new THREE.Group()
  cabin.position.set(0, 0.26, -0.38)
  const cabinBody = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.16, 0.54), trimMat)
  cabinBody.position.y = 0.08
  cabinBody.castShadow = true
  cabin.add(cabinBody)

  const cabinRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.56, 12, 1, false, 0, Math.PI),
    deckMat,
  )
  cabinRoof.rotation.z = Math.PI / 2
  cabinRoof.rotation.y = Math.PI / 2
  cabinRoof.position.y = 0.14
  cabinRoof.scale.set(1, 0.32, 1)
  cabinRoof.castShadow = true
  cabin.add(cabinRoof)

  for (const side of [-1, 1] as const) {
    const port = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 10), brassMat)
    port.rotation.z = Math.PI / 2
    port.position.set(side * 0.225, 0.09, 0.08)
    cabin.add(port)
  }

  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), M.glow('#ffd480', 1.25))
  lantern.position.set(0, 0.22, -0.25)
  cabin.add(lantern)

  tagInteract(cabin, 'boat:gear')
  group.add(cabin)

  // Coiled fishing net & catch crate on foredeck
  const netCoil = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.045, 8, 16), ropeMat)
  netCoil.rotation.x = Math.PI / 2
  netCoil.position.set(-0.18, 0.25, 0.42)
  netCoil.castShadow = true
  tagInteract(netCoil, 'boat:gear')
  group.add(netCoil)

  const deckCrate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.18), deckMat)
  deckCrate.position.set(0.18, 0.28, 0.36)
  deckCrate.rotation.y = 0.25
  deckCrate.castShadow = true
  tagInteract(deckCrate, 'boat:gear')
  group.add(deckCrate)

  // Engine exhaust stack (toggled when engine is installed)
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.4, 10), inkMat)
  exhaust.position.set(0.18, 0.42, -0.72)
  exhaust.visible = false
  group.add(exhaust)

  // Mainmast & rig pivot (rotates with tack heading)
  const rigPivot = new THREE.Group()
  rigPivot.position.set(0, 0.24, 0.15)
  group.add(rigPivot)

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.052, 2.2, 12), inkMat)
  mast.position.y = 1.1
  mast.castShadow = true
  rigPivot.add(mast)

  // Shrouds from masthead to gunwales
  rigPivot.add(
    makeStay(new THREE.Vector3(0, 1.95, 0), new THREE.Vector3(-0.46, 0.06, -0.15), ropeMat),
  )
  rigPivot.add(
    makeStay(new THREE.Vector3(0, 1.95, 0), new THREE.Vector3(0.46, 0.06, -0.15), ropeMat),
  )

  const sailMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(p.accent),
    roughness: 0.85,
    metalness: 0.02,
    side: THREE.DoubleSide,
  })

  const sailGroup = new THREE.Group()
  sailGroup.position.set(0, 1.28, 0)
  rigPivot.add(sailGroup)

  const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 1.38, 8), inkMat)
  yard.rotation.x = Math.PI / 2 - 0.18
  yard.position.y = 0.56
  sailGroup.add(yard)

  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 1.24, 8), inkMat)
  boom.rotation.x = Math.PI / 2
  boom.position.y = -0.56
  sailGroup.add(boom)

  const mainsail = makeSailMesh(1.18, 1.12, sailMat)
  mainsail.rotation.y = Math.PI / 2
  tagInteract(mainsail, 'boat:sail')
  sailGroup.add(mainsail)

  // Foremast & smaller lug foresail
  const forePivot = new THREE.Group()
  forePivot.position.set(0, 0.24, 0.85)
  group.add(forePivot)

  const foremast = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.036, 1.38, 10), inkMat)
  foremast.position.y = 0.69
  foremast.castShadow = true
  forePivot.add(foremast)

  // Forestay to stempost
  group.add(makeStay(new THREE.Vector3(0, 1.5, 0.85), new THREE.Vector3(0, 0.5, 1.35), ropeMat))

  const foreYard = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.84, 8), inkMat)
  foreYard.rotation.x = Math.PI / 2 - 0.2
  foreYard.position.y = 1.12
  forePivot.add(foreYard)

  const foreSailHolder = new THREE.Group()
  foreSailHolder.position.set(0, 1.12, 0)
  forePivot.add(foreSailHolder)

  const foresail = makeSailMesh(0.72, 0.72, sailMat)
  foresail.position.set(0, -0.36, 0)
  foresail.rotation.y = Math.PI / 2
  tagInteract(foresail, 'boat:sail')
  foreSailHolder.add(foresail)

  let currentTex: THREE.CanvasTexture | null = null
  let lastSailRef: SailDesign | undefined
  let lastSailKey = ''
  let lastHullCond = -1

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
      if (hullCond !== lastHullCond) {
        lastHullCond = hullCond
        const wear = 0.72 + (hullCond / 100) * 0.28
        hullMat.color.set(p.hull).multiplyScalar(wear)
      }
    }

    if (sail && sail !== lastSailRef) {
      lastSailRef = sail
      applySailDesign(sail)
    }

    const trim: SailTrim = sortie?.sailTrim ?? 'balanced'
    const tack: TackHeading = sortie?.tackHeading ?? 'beam'

    const scaleY = TRIM_SCALE[trim] ?? 0.82
    sailGroup.scale.y = scaleY
    foreSailHolder.scale.y = scaleY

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
