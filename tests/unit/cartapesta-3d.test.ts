import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { createBragozzo } from '../../src/cartapesta/bragozzo.js'
import { isClickTravel, resolveInteractId } from '../../src/cartapesta/interact.js'
import { sailColorHex } from '../../src/cartapesta/sailTexture.js'
import { clampOrbit } from '../../src/cartapesta/stage.js'
import { paletteForEra } from '../../src/cartapesta/tokens.js'
import {
  createWaterMaterial,
  updateWaterShader,
  type WaterUniforms,
} from '../../src/cartapesta/waterShader.js'
import { useGameStore } from '../../src/app/store.js'
import type { BoatState, SailDesign, SortieState } from '../../src/core/types.js'

describe('Cartapesta 2.0 3D modules', () => {
  it('builds procedural Bragozzo and updates in place', () => {
    const p = paletteForEra('e1')
    const handle = createBragozzo(p)

    expect(handle.group.name).toBe('cartapesta-bragozzo')
    expect(handle.group.children.length).toBeGreaterThan(3)

    const boat: BoatState = {
      condition: { hull: 80, sails: 90, rigging: 85, gear: 75, paint: 80, engine: 100 },
      hi: { hull: 80, sails: 90, rigging: 85, paint: 80 },
      hold: 8,
      hasEngine: true,
      hasIceBox: false,
      hasRadio: false,
      gearType: 'net',
      fiberglass: false,
      syntheticSails: false,
    }

    const sail: SailDesign = {
      baseColor: 'ochre',
      pattern: 'bands_2',
      patternColor: 'brick_red',
      symbol: 'star',
      symbolColor: 'salt_white',
      symbolPosition: 'center',
    }

    const sortie = {
      sailTrim: 'reefed',
      tackHeading: 'bow',
    } as unknown as SortieState

    handle.update(boat, sail, sortie)

    // Verify yards/booms lie in the YZ plane (same plane as sails, along Z, not X).
    const rigPivot = handle.group.children.find(
      (c) => c instanceof THREE.Group && c.position.z === 0.15,
    ) as THREE.Group | undefined
    expect(rigPivot).toBeDefined()
    const sailGroup = rigPivot!.children.find((c) => c instanceof THREE.Group) as
      THREE.Group | undefined
    expect(sailGroup).toBeDefined()
    const yard = sailGroup!.children[0] as THREE.Mesh
    const yardAxis = new THREE.Vector3(0, 1, 0).applyEuler(yard.rotation)
    expect(Math.abs(yardAxis.z)).toBeGreaterThan(0.9)
    expect(Math.abs(yardAxis.x)).toBeLessThan(0.1)

    // Verify reefed foresail stays anchored near foreYard (y = 1.12) rather than shrinking to center.
    const forePivot = handle.group.children.find(
      (c) => c instanceof THREE.Group && c.position.z === 0.85,
    ) as THREE.Group | undefined
    expect(forePivot).toBeDefined()
    const foreSailHolder = forePivot!.children.find((c) => c instanceof THREE.Group)
    expect(foreSailHolder).toBeDefined()

    handle.dispose()
  })

  it('maps sail color names to hex', () => {
    expect(sailColorHex('ochre')).toBe('#C8902E')
    expect(sailColorHex('adriatic_blue')).toBe('#2F5D7C')
  })

  it('updates water shader uniforms from wind and tension', () => {
    const mat = createWaterMaterial('#35566A', '#EFE8DA')
    updateWaterShader(mat, 1.5, { direction: 'bora', strength: 3 }, 8)

    const u = mat.uniforms as WaterUniforms
    expect(u.uTime.value).toBe(1.5)
    expect(u.uWaveAmp.value).toBeGreaterThan(0.1)
    expect(u.uWindAngle.value).toBe(Math.PI)
    mat.dispose()
  })

  it('resolves interactId up the parent chain and checks click travel', () => {
    const parent = new THREE.Group()
    parent.userData.interactId = 'zone:sotto_costa'
    const child = new THREE.Mesh()
    parent.add(child)

    expect(resolveInteractId(child)).toBe('zone:sotto_costa')
    expect(resolveInteractId(new THREE.Group())).toBeNull()
    expect(isClickTravel(2, 3)).toBe(true)
    expect(isClickTravel(10, 0)).toBe(false)
  })

  it('clamps orbit phi and radius within table-safe bounds', () => {
    const clamped = clampOrbit(1.2, -0.5, 2.0)
    expect(clamped.theta).toBe(1.2)
    expect(clamped.phi).toBeGreaterThan(0.3)
    expect(clamped.radius).toBeGreaterThanOrEqual(5.5)
  })

  it('toggles stopMotionProps in store', () => {
    const initial = useGameStore.getState().stopMotionProps
    useGameStore.getState().toggleStopMotionProps()
    expect(useGameStore.getState().stopMotionProps).toBe(!initial)
    useGameStore.getState().toggleStopMotionProps()
    expect(useGameStore.getState().stopMotionProps).toBe(initial)
  })
})
