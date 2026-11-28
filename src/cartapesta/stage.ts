/**
 * Stage: renderer, camera, lights and the table.
 *
 * One warm key light (the lamp) plus a cool fill, soft shadows, and a
 * perspective camera at a 3/4 table view. The renderer is created only in a
 * browser; the React wrapper probes for WebGL before constructing this.
 */

import * as THREE from 'three'
import type { GateWeave } from './animation/twelveFps.js'

const CAMERA_BASE = new THREE.Vector3(6.2, 5.4, 7.6)
const CAMERA_TARGET = new THREE.Vector3(0, 0.6, 0)

export class Stage {
  readonly scene = new THREE.Scene()
  readonly camera: THREE.PerspectiveCamera
  readonly renderer: THREE.WebGLRenderer
  readonly root = new THREE.Group()

  private readonly key: THREE.DirectionalLight
  private readonly fill: THREE.HemisphereLight
  private readonly lamp: THREE.PointLight

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    this.renderer.setPixelRatio(
      Math.min(typeof window === 'undefined' ? 1 : window.devicePixelRatio, 2),
    )
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.outputColorSpace = THREE.SRGBColorSpace

    this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100)
    this.camera.position.copy(CAMERA_BASE)
    this.camera.lookAt(CAMERA_TARGET)

    this.key = new THREE.DirectionalLight(0xffe0b0, 2.4)
    this.key.position.set(5, 8, 4)
    this.key.castShadow = true
    this.key.shadow.mapSize.set(1024, 1024)
    this.key.shadow.camera.near = 1
    this.key.shadow.camera.far = 30
    this.scene.add(this.key)

    this.fill = new THREE.HemisphereLight(0x445566, 0x221a12, 0.7)
    this.scene.add(this.fill)

    this.lamp = new THREE.PointLight(0xffc070, 1.2, 20)
    this.lamp.position.set(-3, 3.2, 2)
    this.scene.add(this.lamp)

    this.scene.add(this.root)
  }

  resize(width: number, height: number): void {
    if (width <= 0 || height <= 0) return

    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }

  render(weave: GateWeave): void {
    this.camera.position.set(CAMERA_BASE.x + weave.x, CAMERA_BASE.y + weave.y, CAMERA_BASE.z)
    this.camera.lookAt(CAMERA_TARGET)
    this.camera.rotation.z += weave.roll
    this.renderer.render(this.scene, this.camera)
  }

  dispose(): void {
    this.renderer.dispose()
    this.scene.clear()
  }
}
