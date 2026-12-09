/**
 * CartapestaRuntime: owns the stage, swaps sets, drives 60fps camera/water/boat
 * motion + optional 12fps prop stepping, and dispatches 3D raycast interactions.
 */

import * as THREE from 'three'
import type { BoatState, SailDesign, SortieState } from '../core/types.js'
import { Stage } from './stage.js'
import { buildSet } from './sets/build.js'
import { setFor } from './sets/mapping.js'
import type { SetId, TabId } from './sets/mapping.js'
import { paletteForEra } from './tokens.js'
import type { EraId } from './eraPalettes.js'
import { gateWeave, steppedTime } from './animation/twelveFps.js'
import type { BragozzoHandle } from './bragozzo.js'
import { updateWaterShader } from './waterShader.js'
import { stormIntensity, updateRain } from './weather/rain.js'
import { DioramaRaycaster, isClickTravel, type InteractHandler } from './interact.js'

export interface RuntimeState {
  activeTab: string
  phase: string
  era: EraId
  boat?: BoatState
  sail?: SailDesign
  sortie?: SortieState
  stopMotionProps?: boolean
}

export class CartapestaRuntime {
  private readonly canvas: HTMLCanvasElement
  private readonly stage: Stage
  private readonly getState: () => RuntimeState
  private readonly onInteract?: InteractHandler
  private readonly observer: ResizeObserver | null
  private readonly timer: THREE.Timer
  private readonly raycaster = new DioramaRaycaster()

  private current: THREE.Group | null = null
  private setId: SetId | null = null
  private era: EraId | null = null
  private raf = 0
  private disposed = false

  private dragging = false
  private downX = 0
  private downY = 0
  private lastX = 0
  private lastY = 0

  constructor(
    canvas: HTMLCanvasElement,
    getState: () => RuntimeState,
    onInteract?: InteractHandler,
  ) {
    this.canvas = canvas
    this.stage = new Stage(canvas)
    this.getState = getState
    this.onInteract = onInteract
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
      window.addEventListener('pointermove', this.onWindowPointerMove, { passive: true })
    }

    this.canvas.addEventListener('pointerdown', this.onPointerDown)
    window.addEventListener('pointermove', this.onCanvasDrag)
    window.addEventListener('pointerup', this.onPointerUp)
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false })
  }

  resetCamera(): void {
    this.stage.resetCamera()
  }

  /** Toggle the bloom + era grade post chain (QA A/B and dev diagnostics). */
  setPostfxEnabled(enabled: boolean): void {
    this.stage.setPostfxEnabled(enabled)
  }

  private onWindowPointerMove = (event: PointerEvent): void => {
    const nx = (event.clientX / window.innerWidth) * 2 - 1
    const ny = (event.clientY / window.innerHeight) * 2 - 1
    this.stage.setPointer(nx, ny)
  }

  private onPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0) {
      return
    }
    this.dragging = true
    this.downX = event.clientX
    this.downY = event.clientY
    this.lastX = event.clientX
    this.lastY = event.clientY
  }

  private onCanvasDrag = (event: PointerEvent): void => {
    if (this.dragging) {
      const dx = event.clientX - this.lastX
      const dy = event.clientY - this.lastY
      this.lastX = event.clientX
      this.lastY = event.clientY
      this.stage.orbitDelta(dx, dy)
      return
    }

    if (event.target === this.canvas) {
      const hit = this.raycaster.pick(
        event.clientX,
        event.clientY,
        this.canvas.getBoundingClientRect(),
        this.stage.camera,
        this.stage.root,
      )
      if (this.raycaster.setHovered(hit)) {
        this.canvas.style.cursor = hit ? 'pointer' : 'grab'
      }
    }
  }

  private onPointerUp = (event: PointerEvent): void => {
    if (!this.dragging) {
      return
    }
    this.dragging = false

    if (isClickTravel(event.clientX - this.downX, event.clientY - this.downY)) {
      const hit = this.raycaster.pick(
        event.clientX,
        event.clientY,
        this.canvas.getBoundingClientRect(),
        this.stage.camera,
        this.stage.root,
      )
      if (hit && this.onInteract) {
        this.onInteract(hit)
      }
    }
  }

  private onWheel = (event: WheelEvent): void => {
    event.preventDefault()
    this.stage.zoomDelta(event.deltaY)
  }

  private loop = (): void => {
    if (this.disposed) {
      return
    }

    const state = this.sync()

    this.timer.update()
    const dt = Math.min(Math.max(this.timer.getDelta(), 0), 0.1)
    const elapsed = this.timer.getElapsed()
    const useStepped = state.stopMotionProps ?? true
    this.stage.setGrainStepped(useStepped)
    const propTime = useStepped ? steppedTime(elapsed) : elapsed
    const weave = useStepped ? gateWeave(Math.floor(propTime * 12)) : { x: 0, y: 0, roll: 0 }

    if (this.current) {
      const bragozzo = this.current.userData.bragozzo as BragozzoHandle | undefined
      if (bragozzo) {
        bragozzo.update(state.boat, state.sail, state.sortie)
        bragozzo.group.rotation.x = Math.sin(elapsed * 1.4) * 0.025
        bragozzo.group.rotation.z = Math.cos(elapsed * 1.1) * 0.03
      }

      const seaMesh = this.current.userData.seaMesh as THREE.Mesh | undefined
      if (seaMesh && seaMesh.material instanceof THREE.ShaderMaterial) {
        updateWaterShader(
          seaMesh.material,
          elapsed,
          state.sortie?.prevailingWind,
          state.sortie?.tension ?? 0,
        )
      }

      const props = (this.current.userData.props as THREE.Object3D[] | undefined) ?? []
      for (let i = 0; i < props.length; i++) {
        const prop = props[i]!
        if (prop.userData.baseY === undefined) {
          prop.userData.baseY = prop.position.y
        }
        prop.position.y = (prop.userData.baseY as number) + Math.sin(propTime * 2 + i) * 0.025
      }

      const rain = this.current.userData.rain as THREE.LineSegments | undefined
      if (rain) {
        updateRain(rain, propTime, stormIntensity(state.sortie?.tension ?? 0))
      }
    }

    this.stage.setMood(state.phase, state.sortie?.tension ?? 0)
    this.stage.render(weave, dt)
    this.raf = requestAnimationFrame(this.loop)
  }

  private sync(): RuntimeState {
    const state = this.getState()
    this.stage.setEra(state.era)
    const nextSet = setFor(state.activeTab as TabId, state.phase)

    if (nextSet !== this.setId || state.era !== this.era) {
      this.setId = nextSet
      this.era = state.era
      this.rebuild(nextSet)
    }

    return state
  }

  private rebuild(id: SetId): void {
    if (this.current) {
      const prevBoat = this.current.userData.bragozzo as BragozzoHandle | undefined
      prevBoat?.dispose()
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
      window.removeEventListener('pointermove', this.onWindowPointerMove)
      window.removeEventListener('pointermove', this.onCanvasDrag)
      window.removeEventListener('pointerup', this.onPointerUp)
    }

    this.canvas.removeEventListener('pointerdown', this.onPointerDown)
    this.canvas.removeEventListener('wheel', this.onWheel)

    if (this.current) {
      const prevBoat = this.current.userData.bragozzo as BragozzoHandle | undefined
      prevBoat?.dispose()
      this.disposeGroup(this.current)
      this.current = null
    }

    this.stage.dispose()
  }
}
