import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { eraPalettes } from '../../src/cartapesta/eraPalettes.js'
import {
  ERA_GRADES,
  createGradePass,
  gradeForEra,
  stormGrade,
  updateGradePass,
  type GradeUniforms,
} from '../../src/cartapesta/post/grade.js'
import * as M from '../../src/cartapesta/materials.js'

describe('Cartapesta film grade pass', () => {
  it('grades every era palette', () => {
    const eras = eraPalettes.map((p) => p.id).sort()
    expect(Object.keys(ERA_GRADES).sort()).toEqual(eras)
  })

  it('falls back to the Era I grade for unknown eras', () => {
    expect(gradeForEra('nope' as never)).toBe(ERA_GRADES.e1)
  })

  it('darkens the vignette and crushes saturation as storms rise', () => {
    const calm = gradeForEra('e1')
    const stormy = stormGrade(calm, 1)

    expect(stormy.vignette).toBeGreaterThan(calm.vignette)
    expect(stormy.saturation).toBeLessThan(calm.saturation)
    expect(stormGrade(calm, 5).vignette).toBe(stormy.vignette)
  })

  it('drives grade uniforms without a WebGL context', () => {
    const pass = createGradePass()
    const params = gradeForEra('e4')
    const res = new THREE.Vector2(1280, 720)

    updateGradePass(pass, params, 0.25, res)

    const u = pass.uniforms as GradeUniforms
    expect(u.uTime.value).toBe(0.25)
    expect(u.uVignette.value).toBe(params.vignette)
    expect(u.uSaturation.value).toBe(params.saturation)
    expect(u.uTint.value.getHexString()).toBe(new THREE.Color(params.tint).getHexString())
    expect(u.uResolution.value.toArray()).toEqual([1280, 720])
  })
})

describe('Cartapesta physical materials', () => {
  it('varnishes hull wood with a clearcoat', () => {
    const mat = M.varnish('#8A5A34')
    expect(mat).toBeInstanceOf(THREE.MeshPhysicalMaterial)
    expect(mat.clearcoat).toBeGreaterThan(0)
  })

  it('glazes windows with a transparent clearcoat pane', () => {
    const mat = M.glass('#C8902E')
    expect(mat).toBeInstanceOf(THREE.MeshPhysicalMaterial)
    expect(mat.transparent).toBe(true)
    expect(mat.opacity).toBeLessThan(1)
    expect(mat.clearcoat).toBe(1)
  })

  it('gives fish skin a wet sheen', () => {
    const mat = M.fishSkin('#9AA5B1')
    expect(mat).toBeInstanceOf(THREE.MeshPhysicalMaterial)
    expect(mat.sheen).toBeGreaterThan(0)
  })
})
