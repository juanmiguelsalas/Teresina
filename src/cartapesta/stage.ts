/**
 * Stage: renderer, camera, lights and the table.
 *
 * One warm key light (the lamp) plus a cool fill, soft shadows, and a
 * perspective camera at a 3/4 table view. The renderer is created only in a
 * browser; the React wrapper probes for WebGL before constructing this.
 */

import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import type { GateWeave } from './animation/twelveFps.js'
import type { SetId } from './sets/mapping.js'

const CAMERA_BASE = new THREE.Vector3(6.2, 5.4, 7.6)
const CAMERA_TARGET = new THREE.Vector3(0, 0.6, 0)

/**
 * Per-set camera framing: a small offset from the base 3/4 view so each
 * diorama is composed, not just centred. Values are metres on the table.
 */
const FRAMING: Record<SetId, [number, number, number]> = {
  title: [0, 0.2, 0.4],
  prologue: [0, 0.1, 0.2],
  dawn: [-0.3, 0.15, 0],
  prep: [0.2, 0.1, 0.3],
  sea: [0, 0.35, 0.5],
  harbor: [0.3, 0.2, 0.2],
  market: [-0.2, 0.1, 0.3],
  squero: [0.2, 0.25, 0.1],
  charter: [0, 0.1, 0.2],
  settlement: [-0.3, 0.15, 0.2],
  logbook: [0.2, 0.2, 0.3],
  handover: [0, 0.15, 0.2],
  epilogue: [0, 0.1, 0.3],
  tavern: [0, 0.1, 0.2],
  event: [0, 0.1, 0.2],
  drawer: [0, 0.05, 0.2],
  settings: [0, 0.1, 0.2],
}

export class Stage {
  readonly scene = new THREE.Scene()
  readonly camera: THREE.PerspectiveCamera
  readonly renderer: THREE.WebGLRenderer
  readonly root = new THREE.Group()

  private readonly key: THREE.DirectionalLight
  private readonly fill: THREE.HemisphereLight
  private readonly lamp: THREE.PointLight

  private readonly frameOffset = new THREE.Vector3()
  private readonly pointer = new THREE.Vector2()
  private readonly smoothPointer = new THREE.Vector2()

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    this.renderer.setPixelRatio(
      Math.min(typeof window === 'undefined' ? 1 : window.devicePixelRatio, 2),
    )
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.0

    this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100)
    this.camera.position.copy(CAMERA_BASE)
    this.camera.lookAt(CAMERA_TARGET)

    this.key = new THREE.DirectionalLight(0xffe0b0, 2.4)
    this.key.position.set(5, 8, 4)
    this.key.castShadow = true
    this.key.shadow.mapSize.set(2048, 2048)
    this.key.shadow.camera.near = 1
    this.key.shadow.camera.far = 20
    this.key.shadow.camera.left = -5
    this.key.shadow.camera.right = 5
    this.key.shadow.camera.top = 3.5
    this.key.shadow.camera.bottom = -3.5
    this.scene.add(this.key)
    this.scene.add(this.key.target)

    this.fill = new THREE.HemisphereLight(0x445566, 0x221a12, 0.7)
    this.scene.add(this.fill)

    this.lamp = new THREE.PointLight(0xffc070, 1.2, 20)
    this.lamp.position.set(-3, 3.2, 2)
    this.scene.add(this.lamp)

    const pmrem = new THREE.PMREMGenerator(this.renderer)
    const room = new RoomEnvironment()
    this.scene.environment = pmrem.fromScene(room, 0.04).texture
    room.dispose()
    pmrem.dispose()

    this.scene.add(this.root)
  }

  resize(width: number, height: number): void {
    if (width <= 0 || height <= 0) return

    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }

  /** Frame the camera for a set change (called by the runtime on rebuild). */
  setFraming(id: SetId): void {
    const [x, y, z] = FRAMING[id] ?? FRAMING.title
    this.frameOffset.set(x, y, z)
  }

  /** Normalised pointer (-1..1) for a subtle parallax sway. */
  setPointer(x: number, y: number): void {
    this.pointer.set(x, y)
  }

  render(weave: GateWeave): void {
    this.smoothPointer.lerp(this.pointer, 0.05)

    const px = this.smoothPointer.x * 0.35
    const py = this.smoothPointer.y * 0.25

    this.camera.position.set(
      CAMERA_BASE.x + this.frameOffset.x + weave.x + px,
      CAMERA_BASE.y + this.frameOffset.y + weave.y + py,
      CAMERA_BASE.z + this.frameOffset.z,
    )
    this.camera.lookAt(CAMERA_TARGET)
    this.camera.rotation.z += weave.roll
    this.renderer.render(this.scene, this.camera)
  }

  dispose(): void {
    this.renderer.dispose()
    this.scene.clear()
  }
}
