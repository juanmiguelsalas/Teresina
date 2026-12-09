import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { isRain, makeRain, stormIntensity, updateRain } from '../../src/cartapesta/weather/rain.js'
import { buildSet } from '../../src/cartapesta/sets/build.js'
import { paletteForEra } from '../../src/cartapesta/tokens.js'

describe('Cartapesta storm rain', () => {
  it('opens the curtain only once tension builds', () => {
    expect(stormIntensity(0)).toBe(0)
    expect(stormIntensity(3.4)).toBe(0)
    expect(stormIntensity(10)).toBe(1)
    expect(stormIntensity(7)).toBeGreaterThan(stormIntensity(4))
    expect(stormIntensity(20)).toBe(1)
  })

  it('builds a deterministic hidden curtain of drops', () => {
    const rain = makeRain()

    expect(rain).toBeInstanceOf(THREE.LineSegments)
    expect(rain.name).toBe('cartapesta-rain')
    expect(rain.visible).toBe(false)
    expect(rain.geometry.getAttribute('position').count).toBe(1240)
    expect(rain.userData.rainSpeeds).toBeInstanceOf(Float32Array)

    const twin = makeRain()
    expect(Array.from(twin.geometry.getAttribute('position').array)).toEqual(
      Array.from(rain.geometry.getAttribute('position').array),
    )
  })

  it('falls every drop on the stop-motion grid and wraps at the floor', () => {
    const rain = makeRain()
    const attr = rain.geometry.getAttribute('position') as THREE.BufferAttribute

    updateRain(rain, 1.5, 0)
    expect(rain.visible).toBe(false)
    expect((rain.material as THREE.LineBasicMaterial).opacity).toBe(0)

    const version = attr.version
    updateRain(rain, 1.5, 0.8)
    expect(rain.visible).toBe(true)
    expect((rain.material as THREE.LineBasicMaterial).opacity).toBeCloseTo(0.48, 5)
    expect(attr.version).toBeGreaterThan(version)

    for (let i = 0; i < attr.count; i++) {
      const y = attr.getY(i)
      // Top vertices wrap inside [FLOOR, CEILING); the streak tail may dip
      // just under the sea surface before the drop wraps.
      expect(y).toBeGreaterThanOrEqual(-0.2)
      expect(y).toBeLessThan(3.5)
    }

    const first = attr.getY(0)
    updateRain(rain, 6, 1)
    expect(attr.getY(0)).not.toBe(first)
  })

  it('is recognized by name for disposal paths', () => {
    expect(isRain(makeRain())).toBe(true)
    expect(isRain(new THREE.Mesh())).toBe(false)
  })

  it('ships inside the sea set and stays out of the harbor set', () => {
    const sea = buildSet('sea', { palette: paletteForEra('e1'), era: 'e1' })
    expect(sea.userData.rain).toBeInstanceOf(THREE.LineSegments)

    const harbor = buildSet('harbor', { palette: paletteForEra('e1'), era: 'e1' })
    expect(harbor.userData.rain).toBeUndefined()
  })
})
