/**
 * Set builders: one diorama arrangement per screen.
 *
 * Each builder returns a Group already positioned on the table (top surface at
 * y = 0). Live handles (Bragozzo, animated sea mesh, stepped paper props) are
 * attached on `userData` so the runtime can update them in place at 60fps or
 * 12fps without rebuilding the diorama.
 */

import * as THREE from 'three'
import type { PaperPalette } from '../tokens.js'
import type { SetId } from './mapping.js'
import * as K from '../kitbash.js'
import * as M from '../materials.js'
import { createBragozzo, type BragozzoHandle } from '../bragozzo.js'
import { makeAnimatedSea } from '../waterShader.js'
import { makeRain } from '../weather/rain.js'

export interface SetContext {
  palette: PaperPalette
  era: string
}

const ZONE_BUOYS: ReadonlyArray<{ id: string; x: number; z: number }> = [
  { id: 'zone:sotto_costa', x: -2.4, z: 1.3 },
  { id: 'zone:mezzo', x: -0.9, z: -1.4 },
  { id: 'zone:largo', x: 1.8, z: -1.5 },
]

function makeBuoy(p: PaperPalette, id: string): THREE.Group {
  const g = new THREE.Group()
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.1, 8), M.clay(p.accent))
  base.position.y = 0.05
  base.castShadow = true
  g.add(base)

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 6), M.clay(p.ink))
  post.position.y = 0.25
  g.add(post)

  const flag = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.18, 4), M.paper(p.warning))
  flag.position.y = 0.44
  flag.castShadow = true
  g.add(flag)

  g.userData.interactId = id
  g.traverse((c) => {
    c.userData.interactId = id
  })

  return g
}

function attachLive(
  g: THREE.Group,
  bragozzo?: BragozzoHandle,
  seaMesh?: THREE.Mesh,
  props: THREE.Object3D[] = [],
  rain?: THREE.LineSegments,
): THREE.Group {
  g.userData.bragozzo = bragozzo
  g.userData.seaMesh = seaMesh
  g.userData.props = props
  g.userData.rain = rain
  return g
}

function title(p: PaperPalette): THREE.Group {
  const g = new THREE.Group()
  g.add(K.makeTable(p))

  const seaMesh = makeAnimatedSea(p.water, p.paper, 7.6, 4.4)
  seaMesh.position.y = 0.04
  g.add(seaMesh)

  const boat = createBragozzo(p)
  boat.group.position.set(0, 0.14, 0)
  g.add(boat.group)

  const sun = K.makeSun(p)
  sun.position.set(-2.4, 2.4, -1.6)
  g.add(sun)

  const palm = K.makePalm(p)
  palm.position.set(2.6, 0, -1.4)
  g.add(palm)

  return attachLive(g, boat, seaMesh, [sun, palm])
}

function dawn(p: PaperPalette): THREE.Group {
  const g = new THREE.Group()
  g.add(K.makeTable(p))

  const sun = K.makeSun(p)
  sun.position.set(-2.2, 2.2, -1.8)
  g.add(sun)

  const house = K.makeHouse(p)
  house.position.set(2.2, 0, -1.2)
  g.add(house)

  const props: THREE.Object3D[] = [sun]
  for (let i = 0; i < 3; i++) {
    const card = K.makeCard(p, i === 0 ? p.accent : p.paper)
    card.position.set(-1.2 + i * 0.9, 0.05, 1.2)
    card.rotation.y = -0.3 + i * 0.3
    card.userData.interactId = `prop:forecast-${i}`
    g.add(card)
    props.push(card)
  }

  return attachLive(g, undefined, undefined, props)
}

function prep(p: PaperPalette): THREE.Group {
  const g = new THREE.Group()
  g.add(K.makeTable(p))

  const boat = createBragozzo(p)
  boat.group.position.set(0, 0.35, 0)
  g.add(boat.group)

  const props: THREE.Object3D[] = []
  for (const [x, z] of [
    [-1.6, 0.8],
    [1.6, 0.8],
  ] as const) {
    const crate = K.makeCrate(p)
    crate.position.set(x, 0, z)
    crate.userData.interactId = 'prop:supplies'
    g.add(crate)
    props.push(crate)
  }

  const crew = K.makePuppet(p)
  crew.position.set(-0.4, 0, 1.4)
  crew.userData.interactId = 'prop:crew'
  g.add(crew)
  props.push(crew)

  return attachLive(g, boat, undefined, props)
}

function sea(p: PaperPalette): THREE.Group {
  const g = new THREE.Group()
  g.add(K.makeTable(p))

  const seaMesh = makeAnimatedSea(p.water, p.paper, 8.2, 5.2)
  seaMesh.position.y = 0.04
  g.add(seaMesh)

  const boat = createBragozzo(p)
  boat.group.position.set(0, 0.16, 0)
  g.add(boat.group)

  const cloud = K.makeCloud(p)
  cloud.position.set(1.8, 2.2, -1.2)
  cloud.scale.setScalar(1.4)
  g.add(cloud)

  const props: THREE.Object3D[] = [cloud]
  for (const buoySpec of ZONE_BUOYS) {
    const buoy = makeBuoy(p, buoySpec.id)
    buoy.position.set(buoySpec.x, 0.04, buoySpec.z)
    g.add(buoy)
    props.push(buoy)
  }

  const fishColors = ['#B8452F', '#8FA6B8', '#C2703F']
  for (let i = 0; i < 3; i++) {
    const fish = K.makeFish(p, fishColors[i]!, 0.85)
    fish.position.set(-1.4 + i * 1.3, 0.1, 1.65)
    fish.rotation.y = i * 1.1
    g.add(fish)
    props.push(fish)
  }

  // Storm curtain: hidden until the sortie tension opens the sky.
  const rain = makeRain()
  g.add(rain)

  return attachLive(g, boat, seaMesh, props, rain)
}

function harbor(p: PaperPalette): THREE.Group {
  const g = new THREE.Group()
  g.add(K.makeTable(p))

  const seaMesh = makeAnimatedSea(p.water, p.paper, 8, 2.4)
  seaMesh.position.set(0, 0.03, 1.3)
  g.add(seaMesh)

  const houses: Array<[number, number, string?]> = [
    [-2.4, -1.2, p.land],
    [-0.8, -1.6, p.paper],
    [0.9, -1.3, p.land],
    [2.4, -1.5, p.accent],
  ]

  for (const [x, z, tint] of houses) {
    const house = K.makeHouse(p, tint)
    house.position.set(x, 0, z)
    g.add(house)
  }

  const boat = createBragozzo(p)
  boat.group.position.set(0, 0.14, 1.25)
  boat.group.scale.setScalar(0.75)
  g.add(boat.group)

  return attachLive(g, boat, seaMesh)
}

function market(p: PaperPalette): THREE.Group {
  const g = new THREE.Group()
  g.add(K.makeTable(p))

  const stall = K.makeHouse(p, p.paper)
  stall.position.set(0, 0, -1.2)
  stall.scale.set(1.6, 0.8, 0.8)
  stall.userData.interactId = 'prop:market-stall'
  g.add(stall)

  const colors = ['#9AA39A', '#8FA6B8', '#B8452F', '#C2703F']
  const props: THREE.Object3D[] = []

  for (let i = 0; i < 4; i++) {
    const fish = K.makeFish(p, colors[i]!, 0.8)
    fish.position.set(-1.5 + i * 1, 0.15, 0.8)
    g.add(fish)
    props.push(fish)
  }

  const puppet = K.makePuppet(p, p.ink)
  puppet.position.set(1.8, 0, 0.4)
  g.add(puppet)
  props.push(puppet)

  return attachLive(g, undefined, undefined, props)
}

function squero(p: PaperPalette): THREE.Group {
  const g = new THREE.Group()
  g.add(K.makeTable(p))

  const boat = createBragozzo(p)
  boat.group.position.set(0.8, 0.56, 0)
  boat.group.rotation.z = 0.04
  g.add(boat.group)

  for (const x of [0.1, 1.5]) {
    const trestle = K.makeCrate(p)
    trestle.position.set(x, 0, 0)
    trestle.scale.set(0.55, 1.15, 0.55)
    g.add(trestle)
  }

  return attachLive(g, boat)
}

function settlement(p: PaperPalette): THREE.Group {
  const g = new THREE.Group()
  g.add(K.makeTable(p))

  const house = K.makeHouse(p)
  house.position.set(-2.2, 0, -1.2)
  g.add(house)

  for (let i = 0; i < 6; i++) {
    const card = K.makeCard(p, i % 2 === 0 ? p.paper : p.warning)
    card.position.set(-1.5 + (i % 3) * 1.1, 0.05, 0.6 + Math.floor(i / 3) * 1.1)
    card.rotation.y = (i - 3) * 0.08
    g.add(card)
  }

  return attachLive(g)
}

function logbook(p: PaperPalette): THREE.Group {
  const g = new THREE.Group()
  g.add(K.makeTable(p))

  const book = K.makeCard(p, p.paper)
  book.scale.set(4, 1, 3)
  book.position.y = 0.05
  g.add(book)

  const puppet = K.makePuppet(p)
  puppet.position.set(2.6, 0, 1.4)
  g.add(puppet)

  return attachLive(g, undefined, undefined, [puppet])
}

function simple(p: PaperPalette, build: (g: THREE.Group) => BragozzoHandle | void): THREE.Group {
  const g = new THREE.Group()
  g.add(K.makeTable(p))
  const boat = build(g)
  return attachLive(g, boat ?? undefined)
}

export function buildSet(id: SetId, ctx: SetContext): THREE.Group {
  const p = ctx.palette

  switch (id) {
    case 'title':
      return title(p)
    case 'prologue':
      return simple(p, (g) => {
        const boat = createBragozzo(p)
        boat.group.position.set(0, 0.2, 0)
        g.add(boat.group)
        return boat
      })
    case 'dawn':
      return dawn(p)
    case 'prep':
      return prep(p)
    case 'sea':
      return sea(p)
    case 'harbor':
      return harbor(p)
    case 'market':
      return market(p)
    case 'squero':
      return squero(p)
    case 'charter':
      return simple(p, (g) => {
        const card = K.makeCard(p)
        card.scale.set(2.4, 1, 3)
        card.position.y = 0.05
        g.add(card)
      })
    case 'settlement':
      return settlement(p)
    case 'logbook':
      return logbook(p)
    case 'handover':
      return simple(p, (g) => {
        const boat = createBragozzo(p)
        boat.group.position.set(0, 0.2, 0)
        g.add(boat.group)

        const elder = K.makePuppet(p, p.ink)
        elder.position.set(-1.2, 0, 1)
        g.add(elder)

        const young = K.makePuppet(p, p.accent)
        young.position.set(1.2, 0, 1)
        g.add(young)

        return boat
      })
    case 'epilogue':
      return simple(p, (g) => {
        const boat = createBragozzo(p)
        boat.group.position.set(0, 0.15, 0)
        boat.group.rotation.y = 0.6
        g.add(boat.group)
        return boat
      })
    case 'tavern':
      return simple(p, (g) => {
        for (let i = 0; i < 4; i++) {
          const card = K.makeCard(p)
          card.position.set(-0.9 + i * 0.6, 0.05, 0.4)
          card.rotation.y = i * 0.2
          g.add(card)
        }
      })
    case 'event':
      return simple(p, (g) => {
        const card = K.makeCard(p, p.paper)
        card.scale.set(2, 1, 2.6)
        card.position.y = 0.05
        g.add(card)
      })
    case 'drawer':
      return simple(p, (g) => {
        for (let i = 0; i < 3; i++) {
          const card = K.makeCard(p)
          card.position.set(-1 + i, 0.05, 0)
          g.add(card)
        }
      })
    case 'settings':
      return simple(p, (g) => {
        const card = K.makeCard(p, p.accent)
        card.position.y = 0.05
        g.add(card)
      })
    default:
      return title(p)
  }
}
