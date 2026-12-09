/**
 * Stage: renderer, orbital camera, dynamic mood lighting, and the table.
 *
 * Supports smooth 60fps preset tweening per SetId, clamped user drag-orbit and
 * scroll-zoom, and era/phase/storm lighting shifts.
 */

import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import type { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import type { GateWeave } from './animation/twelveFps.js'
import { steppedTime } from './animation/twelveFps.js'
import type { SetId } from './sets/mapping.js'
import type { EraId } from './eraPalettes.js'
import { gradeForEra, stormGrade, updateGradePass, createGradePass } from './post/grade.js'

const CAMERA_BASE = new THREE.Vector3(6.2, 5.4, 7.6)
const CAMERA_TARGET = new THREE.Vector3(0, 0.55, 0)

const MIN_RADIUS = 5.5
const MAX_RADIUS = 15.0
const MIN_PHI = 0.38
const MAX_PHI = 1.28
const ORBIT_SENSITIVITY = 0.006
const ZOOM_SENSITIVITY = 0.008
const TWEEN_SPEED = 6.5

const FRAMING: Record<SetId, [number, number, number]> = {
  title: [0, 0.2, 0.4],
  prologue: [0, 0.1, 0.2],
  dawn: [-0.3, 0.15, 0],
  prep: [0.2, 0.1, 0.3],
  sea: [0, 0.35, 0.5],
  harbor: [0.3, 0.2, 0.2],
  market: [-0.2, 0.1, 0.3],
  squero: [0.35, 0.2, -0.3],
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

export function clampOrbit(
  theta: number,
  phi: number,
  radius: number,
): { theta: number; phi: number; radius: number } {
  return {
    theta,
    phi: Math.max(MIN_PHI, Math.min(MAX_PHI, phi)),
    radius: Math.max(MIN_RADIUS, Math.min(MAX_RADIUS, radius)),
  }
}

export class Stage {
  readonly scene = new THREE.Scene()
  readonly camera: THREE.PerspectiveCamera
  readonly renderer: THREE.WebGLRenderer
  readonly root = new THREE.Group()

  private readonly key: THREE.DirectionalLight
  private readonly fill: THREE.HemisphereLight
  private readonly rim: THREE.DirectionalLight
  private readonly lamp: THREE.PointLight
  private readonly composer: EffectComposer
  private readonly bloom: UnrealBloomPass
  private readonly grade: ShaderPass
  private readonly gradeResolution = new THREE.Vector2(1, 1)

  private readonly baseSpherical = new THREE.Spherical()
  private readonly curSpherical = new THREE.Spherical()
  private readonly targetSpherical = new THREE.Spherical()
  private readonly pointer = new THREE.Vector2()
  private readonly smoothPointer = new THREE.Vector2()
  private readonly lookTarget = CAMERA_TARGET.clone()

  private userThetaOffset = 0
  private userPhiOffset = 0
  private userRadiusOffset = 0

  private elapsed = 0
  private era: EraId = 'e1'
  private storm = 0
  private grainStepped = true

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    this.renderer.setPixelRatio(
      Math.min(typeof window === 'undefined' ? 1 : window.devicePixelRatio, 2),
    )
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.04
    this.scene.fog = new THREE.FogExp2(0xeadfce, 0.018)

    this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100)
    this.camera.position.copy(CAMERA_BASE)
    this.camera.lookAt(CAMERA_TARGET)

    this.baseSpherical.setFromVector3(CAMERA_BASE.clone().sub(CAMERA_TARGET))
    this.curSpherical.copy(this.baseSpherical)
    this.targetSpherical.copy(this.baseSpherical)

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
    this.key.shadow.bias = -0.0005
    this.key.shadow.normalBias = 0.02
    this.scene.add(this.key)
    this.scene.add(this.key.target)

    this.fill = new THREE.HemisphereLight(0x668099, 0x2a2016, 0.78)
    this.scene.add(this.fill)

    this.rim = new THREE.DirectionalLight(0xc2d8f0, 0.85)
    this.rim.position.set(-6, 4.5, -6)
    this.scene.add(this.rim)

    this.lamp = new THREE.PointLight(0xffc070, 1.2, 20)
    this.lamp.position.set(-3, 3.2, 2)
    this.scene.add(this.lamp)

    const pmrem = new THREE.PMREMGenerator(this.renderer)
    const room = new RoomEnvironment()
    this.scene.environment = pmrem.fromScene(room, 0.04).texture
    room.dispose()
    pmrem.dispose()

    // Post chain: bloom on the lamp/sun/emissive props, then the era grade
    // (vignette + projector grain + tint), then OutputPass for tone mapping.
    this.composer = new EffectComposer(this.renderer)
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.32, 0.55, 0.85)
    this.composer.addPass(this.bloom)
    this.grade = createGradePass()
    this.composer.addPass(this.grade)
    this.composer.addPass(new OutputPass())

    this.scene.add(this.root)
  }

  resize(width: number, height: number): void {
    if (width <= 0 || height <= 0) {
      return
    }

    this.renderer.setSize(width, height, false)
    this.composer.setSize(width, height)
    this.gradeResolution.set(width, height)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }

  /** Current era drives the grade tint; called by the runtime on era swaps. */
  setEra(era: EraId): void {
    this.era = era
  }

  /** Grain rides the 12fps stop-motion grid unless the user opts out. */
  setGrainStepped(stepped: boolean): void {
    this.grainStepped = stepped
  }

  /** A/B switch for the bloom + grade passes (QA and dev diagnostics). */
  setPostfxEnabled(enabled: boolean): void {
    this.bloom.enabled = enabled
    this.grade.enabled = enabled
  }

  setFraming(id: SetId): void {
    const [x, y, z] = FRAMING[id] ?? FRAMING.title
    const offset = new THREE.Vector3(CAMERA_BASE.x + x, CAMERA_BASE.y + y, CAMERA_BASE.z + z).sub(
      CAMERA_TARGET,
    )

    this.baseSpherical.setFromVector3(offset)
    this.syncTargetSpherical()
  }

  orbitDelta(dx: number, dy: number): void {
    this.userThetaOffset -= dx * ORBIT_SENSITIVITY
    this.userPhiOffset -= dy * ORBIT_SENSITIVITY
    this.syncTargetSpherical()
  }

  zoomDelta(deltaY: number): void {
    this.userRadiusOffset += deltaY * ZOOM_SENSITIVITY
    const clamped = clampOrbit(
      this.baseSpherical.theta + this.userThetaOffset,
      this.baseSpherical.phi + this.userPhiOffset,
      this.baseSpherical.radius + this.userRadiusOffset,
    )
    this.userRadiusOffset = clamped.radius - this.baseSpherical.radius
    this.syncTargetSpherical()
  }

  resetCamera(): void {
    this.userThetaOffset = 0
    this.userPhiOffset = 0
    this.userRadiusOffset = 0
    this.syncTargetSpherical()
  }

  private syncTargetSpherical(): void {
    const clamped = clampOrbit(
      this.baseSpherical.theta + this.userThetaOffset,
      this.baseSpherical.phi + this.userPhiOffset,
      this.baseSpherical.radius + this.userRadiusOffset,
    )

    this.userPhiOffset = clamped.phi - this.baseSpherical.phi
    this.userRadiusOffset = clamped.radius - this.baseSpherical.radius

    this.targetSpherical.set(clamped.radius, clamped.phi, clamped.theta)
  }

  setPointer(x: number, y: number): void {
    this.pointer.set(x, y)
  }

  /** Shift key/fill/lamp mood for phase and storm tension. */
  setMood(phase: string, tension = 0): void {
    const storm = Math.min(tension / 10, 1)
    const night = phase === 'night' || phase === 'settlement'

    this.storm = storm
    // Night lamps and storm lightning bleed a little more into the bloom.
    this.bloom.strength = (night ? 0.5 : 0.32) + storm * 0.18

    if (night) {
      this.key.intensity = 1.1
      this.key.color.set('#b8c8e8')
      this.lamp.intensity = 2.2
      this.fill.intensity = 0.45
      this.rim.intensity = 0.55
      return
    }

    if (phase === 'dawn' || phase === 'forecast' || phase === 'decide') {
      this.key.intensity = 2.2
      this.key.color.set('#ffd4a0')
      this.lamp.intensity = 1.4
      this.fill.intensity = 0.65
      this.rim.intensity = 0.85
      return
    }

    this.key.intensity = 2.4 - storm * 1.1
    this.key.color.set(storm > 0.6 ? '#c8d2dc' : '#ffe0b0')
    this.lamp.intensity = 1.1 + storm * 0.9
    this.fill.intensity = 0.78 - storm * 0.25
    this.rim.intensity = 0.85 - storm * 0.2
  }

  render(weave: GateWeave, dt = 1 / 60): void {
    this.elapsed += dt
    const grainTime = this.grainStepped ? steppedTime(this.elapsed) : this.elapsed
    updateGradePass(
      this.grade,
      stormGrade(gradeForEra(this.era), this.storm),
      grainTime,
      this.gradeResolution,
    )

    this.smoothPointer.lerp(this.pointer, 0.05)
    const alpha = 1 - Math.exp(-TWEEN_SPEED * Math.min(dt, 0.1))

    this.curSpherical.radius += (this.targetSpherical.radius - this.curSpherical.radius) * alpha
    this.curSpherical.phi += (this.targetSpherical.phi - this.curSpherical.phi) * alpha
    this.curSpherical.theta += (this.targetSpherical.theta - this.curSpherical.theta) * alpha

    const pos = new THREE.Vector3().setFromSpherical(this.curSpherical).add(this.lookTarget)
    const px = this.smoothPointer.x * 0.22
    const py = this.smoothPointer.y * 0.16

    this.camera.position.set(pos.x + weave.x + px, pos.y + weave.y + py, pos.z)
    this.camera.lookAt(this.lookTarget)
    this.camera.rotation.z += weave.roll
    this.composer.render(dt)
  }

  dispose(): void {
    this.scene.environment?.dispose()
    this.scene.environment = null
    this.composer.dispose()
    this.renderer.dispose()
    this.scene.clear()
  }
}
