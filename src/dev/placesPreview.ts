/**
 * A preview of every place in the game, drawn side by side.
 *
 * This is a development harness, not part of the game: it puts each place in
 * its own frame so the drawings can be compared and corrected in one look
 * instead of one screen at a time. It is served by Vite at `/places-test.html`.
 */

import { Application, Graphics } from 'pixi.js'
import { scopedRng } from '../core/rng.js'
import { AssetRegistry } from '../game/assets/registry.js'
import { BoatProfile } from '../game/art/places/boatProfile.js'
import { ChartTable } from '../game/art/places/chartTable.js'
import { NetLoft } from '../game/art/places/netLoft.js'
import { OpenSea } from '../game/art/places/openSea.js'
import { Pescheria } from '../game/art/places/pescheria.js'
import { PortCanal } from '../game/art/places/portCanal.js'
import { Squero } from '../game/art/places/squero.js'
import { Village } from '../game/art/places/village.js'
import type { Place } from '../game/art/place.js'

const WIDTH = 680
const HEIGHT = Math.round((WIDTH * 768) / 1376)

interface Entry {
  name: string
  make: (random: () => number, registry: AssetRegistry) => Place
  dress: (place: Place) => void
}

async function main(): Promise<void> {
  const grid = document.querySelector('#grid')
  if (!grid) return

  const rng = scopedRng('places-preview', 'visual')
  const random = () => rng.next()

  // A tiny helper application provides the renderer the texture registry needs.
  const source = new Application()
  await source.init({
    width: 8,
    height: 8,
    antialias: true,
    backgroundAlpha: 0,
    preference: 'webgl',
  })
  const registry = new AssetRegistry(source.renderer)
  const [wave, displace] = await Promise.all([
    registry.load('fx.wave'),
    registry.load('fx.displace.water'),
  ])

  const entries: Entry[] = [
    {
      name: 'The open sea',
      make: (r) => new OpenSea({ wave, displacement: displace, random: r }),
      dress: (place) => place.setDaylight(0.35),
    },
    {
      name: 'The port canal',
      make: (r) => new PortCanal({ random: r }),
      dress: (place) => place.setDaylight(0.5),
    },
    {
      name: 'The market',
      make: (r) => new Pescheria({ random: r }),
      dress: (place) => place.setDaylight(0.62),
    },
    {
      name: 'The boatyard',
      make: (r) => new Squero({ random: r, hasEngine: true }),
      dress: (place) => place.setDaylight(0.42),
    },
    {
      name: 'The village square',
      make: (r) => new Village({ random: r }),
      dress: (place) => place.setDaylight(0.78),
    },
    {
      name: 'The net loft',
      make: (r) => new NetLoft({ random: r }),
      dress: (place) => place.setDaylight(0.98),
    },
    {
      name: 'The chart table',
      make: (r) => new ChartTable({ random: r }),
      dress: () => undefined,
    },
    {
      name: 'The profile of the boat',
      make: (r) => new BoatProfile({ random: r }),
      dress: () => undefined,
    },
  ]

  for (const entry of entries) {
    const app = new Application()
    await app.init({
      width: WIDTH,
      height: HEIGHT,
      antialias: true,
      backgroundAlpha: 0,
      preference: 'webgl',
    })

    const figure = document.createElement('figure')
    const frame = document.createElement('div')
    frame.className = 'frame'
    const caption = document.createElement('figcaption')
    caption.textContent = entry.name
    figure.append(frame, caption)
    grid.append(figure)

    const place = entry.make(random, registry)
    entry.dress(place)
    place.resize(WIDTH, HEIGHT)

    if (place instanceof Pescheria) {
      const g = new Graphics()
      place.buildPriceBoard(g)
      place.buildBackhouse(g)
      place.container.addChild(g)
    }
    if (place instanceof Squero) {
      const g = new Graphics()
      place.buildWorkshop(g)
      place.buildStores(g)
      place.buildEngine(g)
      place.container.addChild(g)
    }
    if (place instanceof Village) {
      const g = new Graphics()
      place.buildSquareFurniture(g)
      place.container.addChild(g)
    }
    if (place instanceof NetLoft) place.buildContents()
    if (place instanceof ChartTable) place.buildPins()

    app.stage.addChild(place.container)
    app.ticker.add(() => place.update(app.ticker.deltaMS))
    frame.append(app.canvas)
  }
}

void main()
