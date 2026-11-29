/**
 * CartapestaRuntime: owns the stage, swaps sets, and drives the 12 fps clock.
 *
 * It reads a tiny slice of the game store each frame (tab, phase, era) and
 * rebuilds the diorama only when the set changes. It never writes to the store.
 */

import * as THREE from 'three'
import { Stage } from './stage.js'
import { buildSet } from './sets/build.js'
import { setFor } from './sets/mapping.js'
import type { SetId, TabId } from './sets/mapping.js'
import { paletteForEra } from './tokens.js'
import type { EraId } from './eraPalettes.js'
import { gateWeave, steppedTime } from './animation/twelveFps.js'

export interface RuntimeState {
  activeTab: string
  phase: string
  era: EraId
}

export class CartapestaRuntime {
  private readonly stage: Stage
  private readonly getState: () => RuntimeState
  private readonly observer: ResizeObserver | null
  private readonly timer: THREE.Timer
  private current: THREE.Group | null = null
  private setId: SetId | null = null
  private era: EraId | null = null
  private raf = 0
  private disposed = false

  constructor(canvas: HTMLCanvasElement, getState: () => RuntimeState) {
    this.stage = new Stage(canvas)
    this.getState = getState
    this.timer = new THREE.Timer()

    const parent = canvas.parentElement ?? canvas
    this.observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => {
            this.stage.resize(canvas.clientWidth, canvas.clientHeight)
          })

    this.observer?.observe(canvas)
    this.stage.resize(
      canvas.clientWidth || parent.clientWidth || 800,
      canvas.clientHeight || parent.clientHeight || 600,
    )
  }

  start(): void {
    this.timer.connect(document)
    this.sync()
    this.loop()

    if (typeof window !== 'undefined') {
      window.addEventListener('pointermove', this.onPointerMove, { passive: true })
    }
  }

  private onPointerMove = (event: PointerEvent): void => {
    const nx = (event.clientX / window.innerWidth) * 2 - 1
    const ny = (event.clientY / window.innerHeight) * 2 - 1
    this.stage.setPointer(nx, ny)
  }

  private loop = (): void => {
    if (this.disposed) return

    this.sync()

    this.timer.update()
    const _dt = Math.min(Math.max(this.timer.getDelta(), 0), 0.1)
    const step = steppedTime(this.timer.getElapsed())
    const weave = gateWeave(Math.floor(step * 12))

    if (this.current) {
      this.current.position.y = Math.sin(step * 1.5) * 0.01
      this.current.rotation.y = Math.sin(step * 0.6) * 0.004
    }

    this.stage.render(weave)
    this.raf = requestAnimationFrame(this.loop)
  }

  private sync(): void {
    const state = this.getState()
    const nextSet = setFor(state.activeTab as TabId, state.phase)

    if (nextSet !== this.setId || state.era !== this.era) {
      this.setId = nextSet
      this.era = state.era
      this.rebuild(nextSet)
    }
  }

  private rebuild(id: SetId): void {
    if (this.current) {
      this.stage.root.remove(this.current)
      this.disposeGroup(this.current)
    }

    const group = buildSet(id, { palette: paletteForEra(this.era!), era: this.era! })

    this.current = group
    this.stage.root.add(group)
    this.stage.setFraming(id)
  }

  private disposeGroup(group: THREE.Group): void {
    group.traverse((child: THREE.Object3D) => {
      if (child instanceof THREE.Mesh || child instanceof THREE.LineSegments) {
        child.geometry.dispose()
        const mat = child.material

        if (Array.isArray(mat)) {
          mat.forEach((m) => m.dispose())
        } else {
          mat.dispose()
        }
      }
    })
  }

  dispose(): void {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    this.observer?.disconnect()
    this.timer.dispose()

    if (typeof window !== 'undefined') {
      window.removeEventListener('pointermove', this.onPointerMove)
    }

    if (this.current) {
      this.disposeGroup(this.current)
      this.current = null
    }

    this.stage.dispose()
  }
}
