/**
 * The scene's four drawing layers.
 *
 * Order is fixed and explicit: backdrop, world, actors, interface. The camera
 * moves the backdrop slower than the world, which is the whole parallax trick —
 * it is cheaper than sorting and it never reorders.
 */

import { Container } from 'pixi.js'

export class RenderStack {
  /** Painted plates and sky. Parallaxed. */
  readonly backdrop = new Container()
  /** The place itself: sea, quay, yard, village. */
  readonly world = new Container()
  /** Boats, people, gulls, crates. */
  readonly actors = new Container()
  /** Gauges, labels, buttons drawn in the canvas. */
  readonly interface = new Container()

  /** The container the scene hands to the director. */
  readonly root = new Container()

  constructor() {
    this.root.addChild(this.backdrop, this.world, this.actors, this.interface)
  }

  /** Empties every layer without destroying the layer containers themselves. */
  clear(): void {
    this.backdrop.removeChildren()
    this.world.removeChildren()
    this.actors.removeChildren()
    this.interface.removeChildren()
  }

  /** The layer a scene should draw a given kind of thing into. */
  layer(kind: 'backdrop' | 'world' | 'actors' | 'interface'): Container {
    switch (kind) {
      case 'backdrop':
        return this.backdrop
      case 'world':
        return this.world
      case 'actors':
        return this.actors
      case 'interface':
        return this.interface
    }
  }
}
