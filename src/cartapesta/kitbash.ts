/**
 * Kitbash library: every object in the diorama is built from primitives.
 *
 * No external models, no binary blobs. A house is a box and a prism, a boat is
 * a hull and a paper sail, a fish is a clay lozenge. This keeps the whole art
 * pipeline in version control and inside the bundle budget.
 */

import * as THREE from 'three'
import type { PaperPalette } from './tokens.js'
import * as M from './materials.js'

type Parent = THREE.Object3D

function add(parent: Parent, child: THREE.Object3D): void {
  parent.add(child)
}

function box(w: number, h: number, d: number, mat: THREE.Material): THREE.Mesh {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
}

/** The table the whole world sits on. */
export function makeTable(_p: PaperPalette): THREE.Group {
  const g = new THREE.Group()
  const wood = M.clay('#6d6247')
  const top = box(9, 0.3, 6, wood)

  top.position.y = -0.15
  top.receiveShadow = true
  add(g, top)

  const legGeo = new THREE.BoxGeometry(0.35, 1.6, 0.35)

  for (const [x, z] of [
    [-3.8, -2.4],
    [3.8, -2.4],
    [-3.8, 2.4],
    [3.8, 2.4],
  ] as const) {
    const leg = new THREE.Mesh(legGeo, wood)

    leg.position.set(x, -1.05, z)
    leg.castShadow = true
    add(g, leg)
  }

  return g
}

/** The single warm lamp that lights the set. */
export function makeLamp(p: PaperPalette): THREE.Group {
  const g = new THREE.Group()
  const brass = M.brass(p.accent)
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.15, 12), brass)

  base.position.y = 0.075
  add(g, base)

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 8), brass)

  stem.position.y = 1.3
  add(g, stem)

  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.5, 12, 1, true), M.paper(p.paper))

  shade.position.y = 2.5
  shade.rotation.x = Math.PI
  add(g, shade)

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), M.glow('#ffdca0', 1.4))

  bulb.position.y = 2.35
  add(g, bulb)

  return g
}

/** A paper house with a cut door and two windows. */
export function makeHouse(p: PaperPalette, tint?: string): THREE.Group {
  const g = new THREE.Group()
  const wall = M.paper(tint ?? p.land)
  const body = box(1.2, 1, 1, wall)

  body.position.y = 0.5
  body.castShadow = true
  body.receiveShadow = true
  add(g, body)

  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.6, 4), M.clay(p.warning))

  roof.position.y = 1.3
  roof.rotation.y = Math.PI / 4
  roof.castShadow = true
  add(g, roof)

  const ink = M.paper(p.ink)
  const door = box(0.28, 0.5, 0.05, ink)

  door.position.set(0, 0.25, 0.51)
  add(g, door)

  for (const x of [-0.32, 0.32]) {
    const win = box(0.24, 0.24, 0.05, M.glow(p.accent, 0.5))

    win.position.set(x, 0.62, 0.51)
    add(g, win)
  }

  return g
}

/** A carved wooden boat with a paper sail. */
export function makeBoat(p: PaperPalette): THREE.Group {
  const g = new THREE.Group()
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.32, 1.8, 8), M.clay(p.hull))

  hull.rotation.z = Math.PI / 2
  hull.scale.set(1, 1, 0.7)
  hull.position.y = 0.25
  hull.castShadow = true
  add(g, hull)

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), M.clay(p.ink))

  mast.position.y = 1.1
  add(g, mast)

  const sailShape = new THREE.Shape()

  sailShape.moveTo(0, 0)
  sailShape.lineTo(0.9, 0.2)
  sailShape.lineTo(0, 1.3)
  sailShape.closePath()

  const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape), M.paper(p.paper))

  sail.position.set(0.05, 0.5, 0)
  sail.material.side = THREE.DoubleSide
  add(g, sail)

  return g
}

/** A clay fish token; `size` scales the whole token. */
export function makeFish(_p: PaperPalette, color: string, size = 1): THREE.Group {
  const g = new THREE.Group()
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), M.clay(color))

  body.scale.set(1.6, 0.8, 0.5)
  add(g, body)

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 4), M.clay(color))

  tail.position.x = -0.34
  tail.rotation.z = Math.PI / 2
  add(g, tail)

  g.scale.setScalar(size)

  return g
}

/** A paper card; `tint` is the face colour. */
export function makeCard(p: PaperPalette, tint?: string): THREE.Group {
  const g = new THREE.Group()
  const face = box(0.7, 0.02, 1, M.paper(tint ?? p.paper))

  face.castShadow = true
  add(g, face)

  const border = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(0.7, 0.02, 1)),
    new THREE.LineBasicMaterial({ color: new THREE.Color(p.ink) }),
  )

  add(g, border)

  return g
}

/** A hand-moved puppet: capsule body, sphere head, paper hat. */
export function makePuppet(p: PaperPalette, tint?: string): THREE.Group {
  const g = new THREE.Group()
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.4, 4, 8), M.clay(tint ?? p.accent))

  body.position.y = 0.45
  body.castShadow = true
  add(g, body)

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), M.paper(p.paper))

  head.position.y = 0.85
  add(g, head)

  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.18, 8), M.clay(p.ink))

  hat.position.y = 1
  add(g, hat)

  return g
}

/** A palm: cylinder trunk and cone fronds. */
export function makePalm(p: PaperPalette): THREE.Group {
  const g = new THREE.Group()
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 1.6, 6), M.clay(p.hull))

  trunk.position.y = 0.8
  trunk.rotation.z = 0.12
  add(g, trunk)

  for (let i = 0; i < 5; i++) {
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.1, 4), M.clay('#4a6b3a'))

    frond.position.y = 1.6
    frond.rotation.y = (i / 5) * Math.PI * 2
    frond.rotation.z = 0.6
    add(g, frond)
  }

  return g
}

/** A crate of clay tokens. */
export function makeCrate(p: PaperPalette): THREE.Group {
  const g = new THREE.Group()
  const body = box(0.6, 0.5, 0.6, M.clay(p.land))

  body.position.y = 0.25
  body.castShadow = true
  add(g, body)

  return g
}

/** A cotton-wool storm cloud. */
export function makeCloud(_p: PaperPalette): THREE.Group {
  const g = new THREE.Group()
  const mat = M.paper('#f4f0e9')

  for (const [x, y, r] of [
    [0, 0, 0.5],
    [0.4, 0.1, 0.38],
    [-0.4, 0.05, 0.34],
  ] as const) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat)

    puff.position.set(x, y, 0)
    add(g, puff)
  }

  return g
}

/** The paper sun on a wire. */
export function makeSun(p: PaperPalette): THREE.Mesh {
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), M.glow(p.ambient, 1.2))

  return sun
}

/** A flat sheet of layered cardboard water. */
export function makeSea(p: PaperPalette, w = 8, d = 5): THREE.Group {
  const g = new THREE.Group()

  for (let i = 0; i < 3; i++) {
    const layer = new THREE.Mesh(new THREE.PlaneGeometry(w, d, 1, 1), M.water(p.water))

    layer.rotation.x = -Math.PI / 2
    layer.position.y = 0.02 + i * 0.03
    layer.receiveShadow = true
    add(g, layer)
  }

  return g
}
