/**
 * Kitbash library: handcrafted Cartapesta diorama props.
 *
 * Every object is procedurally built with smooth multi-part geometry and
 * tactile wood/paper/clay PBR materials so the scene reads as a detailed
 * miniature tabletop set.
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

/** The wood-grained chart table the diorama sits on, with apron and brass corners. */
export function makeTable(p: PaperPalette): THREE.Group {
  const g = new THREE.Group()
  const wood = M.wood('#6b5a42')
  const trim = M.wood('#4c3e2c')
  const brass = M.brass(p.accent)

  const top = box(9.2, 0.28, 6.2, wood)
  top.position.y = -0.14
  top.receiveShadow = true
  add(g, top)

  // Recessed apron frame under the tabletop
  const apron = box(8.6, 0.22, 5.6, trim)
  apron.position.y = -0.36
  apron.receiveShadow = true
  add(g, apron)

  // Brass corner brackets
  for (const [x, z] of [
    [-4.52, -3.02],
    [4.52, -3.02],
    [-4.52, 3.02],
    [4.52, 3.02],
  ] as const) {
    const corner = box(0.24, 0.3, 0.24, brass)
    corner.position.set(x, -0.14, z)
    add(g, corner)
  }

  const legGeo = new THREE.CylinderGeometry(0.18, 0.14, 1.6, 12)
  for (const [x, z] of [
    [-3.9, -2.5],
    [3.9, -2.5],
    [-3.9, 2.5],
    [3.9, 2.5],
  ] as const) {
    const leg = new THREE.Mesh(legGeo, trim)
    leg.position.set(x, -1.1, z)
    leg.castShadow = true
    add(g, leg)
  }

  return g
}

/** The warm brass studio lamp that lights the set. */
export function makeLamp(p: PaperPalette): THREE.Group {
  const g = new THREE.Group()
  const brass = M.brass(p.accent)

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.62, 0.16, 20), brass)
  base.position.y = 0.08
  base.castShadow = true
  add(g, base)

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 2.4, 12), brass)
  stem.position.y = 1.3
  add(g, stem)

  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.52, 24, 1, true), M.paper(p.paper))
  shade.position.y = 2.5
  shade.rotation.x = Math.PI
  shade.material.side = THREE.DoubleSide
  add(g, shade)

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), M.glow('#ffdca0', 1.5))
  bulb.position.y = 2.35
  add(g, bulb)

  return g
}

/** An Adriatic fisherman's cottage with stone plinth, eaves, shutters, and chimney. */
export function makeHouse(p: PaperPalette, tint?: string): THREE.Group {
  const g = new THREE.Group()
  const wall = M.paper(tint ?? p.land)
  const plinthMat = M.clay('#8b8173')
  const roofMat = M.clay(p.warning)
  const woodMat = M.wood(p.hull)
  const ink = M.paper(p.ink)

  const plinth = box(1.26, 0.14, 1.06, plinthMat)
  plinth.position.y = 0.07
  plinth.receiveShadow = true
  add(g, plinth)

  const body = box(1.2, 0.94, 1.0, wall)
  body.position.y = 0.61
  body.castShadow = true
  body.receiveShadow = true
  add(g, body)

  // Overhanging four-sided terracotta roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.04, 0.64, 4), roofMat)
  roof.position.y = 1.38
  roof.rotation.y = Math.PI / 4
  roof.castShadow = true
  add(g, roof)

  const chimney = box(0.16, 0.36, 0.16, plinthMat)
  chimney.position.set(0.28, 1.5, -0.18)
  chimney.castShadow = true
  add(g, chimney)

  const door = box(0.28, 0.5, 0.06, woodMat)
  door.position.set(0, 0.39, 0.51)
  add(g, door)

  for (const x of [-0.34, 0.34]) {
    const frame = box(0.28, 0.28, 0.04, ink)
    frame.position.set(x, 0.72, 0.505)
    add(g, frame)

    const win = box(0.22, 0.22, 0.055, M.glow(p.accent, 0.65))
    win.position.set(x, 0.72, 0.515)
    add(g, win)
  }

  return g
}

/** A carved wooden boat with curved hull and paper lugsail. */
export function makeBoat(p: PaperPalette): THREE.Group {
  const g = new THREE.Group()
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.3, 1.85, 16), M.varnish(p.hull))

  hull.rotation.z = Math.PI / 2
  hull.scale.set(1, 1, 0.68)
  hull.position.y = 0.25
  hull.castShadow = true
  add(g, hull)

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.65, 10), M.wood(p.ink))
  mast.position.y = 1.1
  mast.castShadow = true
  add(g, mast)

  const sailShape = new THREE.Shape()
  sailShape.moveTo(0, 0)
  sailShape.quadraticCurveTo(0.5, 0.12, 0.92, 0.22)
  sailShape.quadraticCurveTo(0.45, 0.75, 0, 1.32)
  sailShape.closePath()

  const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape, 12), M.paper(p.paper))
  sail.position.set(0.05, 0.5, 0)
  sail.material.side = THREE.DoubleSide
  sail.castShadow = true
  add(g, sail)

  return g
}

/** A sculpted clay fish token with dorsal fin, tail fluke, and eyes. */
export function makeFish(p: PaperPalette, color: string, size = 1): THREE.Group {
  const g = new THREE.Group()
  const mat = M.fishSkin(color)

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), mat)
  body.scale.set(1.65, 0.78, 0.46)
  body.castShadow = true
  add(g, body)

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 6), mat)
  tail.position.x = -0.35
  tail.rotation.z = Math.PI / 2
  tail.scale.set(1, 1, 0.35)
  add(g, tail)

  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 4), mat)
  dorsal.position.set(-0.04, 0.18, 0)
  dorsal.rotation.z = 0.35
  dorsal.scale.set(1, 1, 0.3)
  add(g, dorsal)

  const eyeMat = M.paper(p.ink)
  for (const side of [-1, 1] as const) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), eyeMat)
    eye.position.set(0.22, 0.04, side * 0.085)
    add(g, eye)
  }

  g.scale.setScalar(size)
  return g
}

/** A paper card with ink border; `tint` is the face colour. */
export function makeCard(p: PaperPalette, tint?: string): THREE.Group {
  const g = new THREE.Group()
  const face = box(0.7, 0.024, 1, M.paper(tint ?? p.paper))
  face.castShadow = true
  add(g, face)

  const border = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(0.7, 0.024, 1)),
    new THREE.LineBasicMaterial({ color: new THREE.Color(p.ink) }),
  )
  add(g, border)

  return g
}

/** A hand-moved puppet: smooth capsule body, head, scarf collar, and fisherman cap. */
export function makePuppet(p: PaperPalette, tint?: string): THREE.Group {
  const g = new THREE.Group()
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.4, 8, 14), M.clay(tint ?? p.accent))
  body.position.y = 0.45
  body.castShadow = true
  add(g, body)

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 8, 14), M.paper(p.paper))
  collar.rotation.x = Math.PI / 2
  collar.position.y = 0.72
  add(g, collar)

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12), M.paper(p.paper))
  head.position.y = 0.87
  head.castShadow = true
  add(g, head)

  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.18, 14), M.clay(p.ink))
  hat.position.y = 1.03
  hat.castShadow = true
  add(g, hat)

  return g
}

/** A coastal palm with curved trunk and layered fronds. */
export function makePalm(p: PaperPalette): THREE.Group {
  const g = new THREE.Group()
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, 0.75, 0.02),
    new THREE.Vector3(0.2, 1.55, 0.04),
  ])
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.075, 10, false), M.wood(p.hull))
  trunk.castShadow = true
  add(g, trunk)

  const frondMat = M.clay('#4a6b3a')
  for (let i = 0; i < 6; i++) {
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.78, 8), frondMat)
    frond.position.set(0.2, 1.58, 0.04)
    frond.rotation.y = (i / 6) * Math.PI * 2
    frond.rotation.z = 1.05
    frond.scale.set(1, 1, 0.25)
    frond.castShadow = true
    add(g, frond)
  }

  return g
}

/** A slatted wooden crate of clay tokens. */
export function makeCrate(p: PaperPalette): THREE.Group {
  const g = new THREE.Group()
  const crateMat = M.wood(p.land)
  const trimMat = M.wood(p.hull)

  const body = box(0.58, 0.48, 0.58, crateMat)
  body.position.y = 0.24
  body.castShadow = true
  body.receiveShadow = true
  add(g, body)

  for (const y of [0.1, 0.38]) {
    const band = box(0.61, 0.06, 0.61, trimMat)
    band.position.y = y
    add(g, band)
  }

  return g
}

/** A layered cotton-wool cloud. */
export function makeCloud(_p: PaperPalette): THREE.Group {
  const g = new THREE.Group()
  const mat = M.paper('#f4f0e9')

  for (const [x, y, z, r] of [
    [0, 0.04, 0, 0.48],
    [0.38, 0.08, 0.06, 0.36],
    [-0.38, 0.03, -0.04, 0.34],
    [0.16, 0.16, -0.1, 0.3],
    [-0.18, 0.14, 0.1, 0.28],
  ] as const) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat)
    puff.position.set(x, y, z)
    puff.castShadow = true
    add(g, puff)
  }

  return g
}

/** The paper sun on a wire. */
export function makeSun(p: PaperPalette): THREE.Mesh {
  return new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 16), M.glow(p.ambient, 1.25))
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
