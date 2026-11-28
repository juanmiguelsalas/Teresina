/**
 * Set builders: one diorama arrangement per screen.
 *
 * Each builder returns a Group already positioned on the table (top surface at
 * y = 0). The runtime swaps the whole Group when the set changes, so a screen
 * transition is a physical set change, not a CSS fade.
 */

import * as THREE from 'three'
import type { PaperPalette } from '../tokens.js'
import type { SetId } from './mapping.js'
import * as K from '../kitbash.js'

export interface SetContext {
  palette: PaperPalette
  era: string
}

function title(p: PaperPalette): THREE.Group {
  const g = new THREE.Group()

  g.add(K.makeTable(p))
  const sea = K.makeSea(p, 7, 4)

  sea.position.y = 0.02
  g.add(sea)

  const boat = K.makeBoat(p)

  boat.position.set(0, 0.1, 0)
  g.add(boat)

  const sun = K.makeSun(p)

  sun.position.set(-2.4, 2.4, -1.6)
  g.add(sun)

  const palm = K.makePalm(p)

  palm.position.set(2.6, 0, -1.4)
  g.add(palm)

  return g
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

  for (let i = 0; i < 3; i++) {
    const card = K.makeCard(p, i === 0 ? p.accent : p.paper)

    card.position.set(-1.2 + i * 0.9, 0.05, 1.2)
    card.rotation.y = -0.3 + i * 0.3
    g.add(card)
  }

  return g
}

function prep(p: PaperPalette): THREE.Group {
  const g = new THREE.Group()

  g.add(K.makeTable(p))
  const boat = K.makeBoat(p)

  boat.position.set(0, 0.35, 0)
  g.add(boat)

  for (const [x, z] of [
    [-1.6, 0.8],
    [1.6, 0.8],
  ] as const) {
    const crate = K.makeCrate(p)

    crate.position.set(x, 0, z)
    g.add(crate)
  }

  const crew = K.makePuppet(p)

  crew.position.set(-0.4, 0, 1.4)
  g.add(crew)

  return g
}

function sea(p: PaperPalette): THREE.Group {
  const g = new THREE.Group()

  g.add(K.makeTable(p))
  const water = K.makeSea(p, 8, 5)

  g.add(water)

  const boat = K.makeBoat(p)

  boat.position.set(0, 0.15, 0)
  g.add(boat)

  const cloud = K.makeCloud(p)

  cloud.position.set(1.8, 2.2, -1.2)
  cloud.scale.setScalar(1.4)
  g.add(cloud)

  const fishColors = ['#B8452F', '#8FA6B8', '#C2703F']

  for (let i = 0; i < 3; i++) {
    const fish = K.makeFish(p, fishColors[i]!, 0.9)

    fish.position.set(-1.4 + i * 1.3, 0.1, 1.4)
    fish.rotation.y = i * 1.1
    g.add(fish)
  }

  return g
}

function harbor(p: PaperPalette): THREE.Group {
  const g = new THREE.Group()

  g.add(K.makeTable(p))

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

  const boat = K.makeBoat(p)

  boat.position.set(0, 0.1, 1.4)
  boat.scale.setScalar(0.7)
  g.add(boat)

  return g
}

function market(p: PaperPalette): THREE.Group {
  const g = new THREE.Group()

  g.add(K.makeTable(p))
  const stall = K.makeHouse(p, p.paper)

  stall.position.set(0, 0, -1.2)
  stall.scale.set(1.6, 0.8, 0.8)
  g.add(stall)

  const colors = ['#9AA39A', '#8FA6B8', '#B8452F', '#C2703F']

  for (let i = 0; i < 4; i++) {
    const fish = K.makeFish(p, colors[i]!, 0.8)

    fish.position.set(-1.5 + i * 1, 0.15, 0.8)
    g.add(fish)
  }

  const puppet = K.makePuppet(p, p.ink)

  puppet.position.set(1.8, 0, 0.4)
  g.add(puppet)

  return g
}

function squero(p: PaperPalette): THREE.Group {
  const g = new THREE.Group()

  g.add(K.makeTable(p))
  const boat = K.makeBoat(p)

  boat.position.set(0, 0.6, 0)
  boat.rotation.z = 0.05
  g.add(boat)

  for (const x of [-0.8, 0.8]) {
    const trestle = K.makeCrate(p)

    trestle.position.set(x, 0, 0)
    trestle.scale.set(0.6, 1.2, 0.6)
    g.add(trestle)
  }

  return g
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

  return g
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

  return g
}

function simple(p: PaperPalette, build: (g: THREE.Group) => void): THREE.Group {
  const g = new THREE.Group()

  g.add(K.makeTable(p))
  build(g)

  return g
}

export function buildSet(id: SetId, ctx: SetContext): THREE.Group {
  const p = ctx.palette

  switch (id) {
    case 'title':
      return title(p)
    case 'prologue':
      return simple(p, (g) => {
        const boat = K.makeBoat(p)

        boat.position.set(0, 0.2, 0)
        g.add(boat)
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
        const boat = K.makeBoat(p)

        boat.position.set(0, 0.2, 0)
        g.add(boat)

        const elder = K.makePuppet(p, p.ink)

        elder.position.set(-1.2, 0, 1)
        g.add(elder)

        const young = K.makePuppet(p, p.accent)

        young.position.set(1.2, 0, 1)
        g.add(young)
      })
    case 'epilogue':
      return simple(p, (g) => {
        const boat = K.makeBoat(p)

        boat.position.set(0, 0.15, 0)
        boat.rotation.y = 0.6
        g.add(boat)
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
