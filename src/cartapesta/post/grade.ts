/**
 * Cartapesta film grade pass.
 *
 * Runs after bloom and before OutputPass: an aspect-corrected paper vignette,
 * projector grain quantized to the stop-motion grid, and an era tint wash so
 * each era reads like a differently aged reel of film.
 */

import * as THREE from 'three'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import type { EraId } from '../eraPalettes.js'

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform float uTime;
  uniform float uVignette;
  uniform float uGrain;
  uniform vec3 uTint;
  uniform float uTintStrength;
  uniform float uSaturation;
  uniform vec2 uResolution;

  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }

  void main() {
    vec4 texel = texture2D(tDiffuse, vUv);
    vec3 col = texel.rgb;

    // Paper vignette: darkened corners, centered on the frame
    vec2 d = vUv - 0.5;
    col *= clamp(1.0 - uVignette * dot(d, d) * 2.4, 0.0, 1.0);

    // Era wash: tint mix, then saturation lift or crush
    col = mix(col, col * uTint, uTintStrength);
    float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
    col = mix(vec3(lum), col, uSaturation);

    // Projector grain: one fresh noise sample per stop-motion frame
    float n = hash(vUv * uResolution + uTime * 61.7);
    col += (n - 0.5) * uGrain;

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), texel.a);
  }
`

/** Per-era grade: vignette depth, grain amount, tint, and saturation. */
export interface GradeParams {
  vignette: number
  grain: number
  tint: string
  tintStrength: number
  saturation: number
}

export const ERA_GRADES: Record<EraId, GradeParams> = {
  prologue: { vignette: 0.44, grain: 0.1, tint: '#C89A5E', tintStrength: 0.2, saturation: 0.82 },
  e1: { vignette: 0.44, grain: 0.1, tint: '#C89A5E', tintStrength: 0.2, saturation: 0.82 },
  e2: { vignette: 0.3, grain: 0.07, tint: '#F0C4B0', tintStrength: 0.08, saturation: 1.12 },
  e3: { vignette: 0.34, grain: 0.06, tint: '#FFE8D8', tintStrength: 0.1, saturation: 0.95 },
  e4: { vignette: 0.52, grain: 0.12, tint: '#5A6258', tintStrength: 0.18, saturation: 0.7 },
  epilogue: { vignette: 0.26, grain: 0.04, tint: '#FFFFFF', tintStrength: 0.02, saturation: 1.02 },
}

/** Fall back to the Era I grade when an era has no entry. */
export function gradeForEra(era: EraId): GradeParams {
  return ERA_GRADES[era] ?? ERA_GRADES.e1
}

export interface GradeUniforms {
  [uniform: string]: THREE.IUniform<unknown>
  uTime: THREE.IUniform<number>
  uVignette: THREE.IUniform<number>
  uGrain: THREE.IUniform<number>
  uTint: THREE.IUniform<THREE.Color>
  uTintStrength: THREE.IUniform<number>
  uSaturation: THREE.IUniform<number>
  uResolution: THREE.IUniform<THREE.Vector2>
}

/** Storms crush saturation and deepen the vignette; `storm` is 0..1. */
export function stormGrade(params: GradeParams, storm: number): GradeParams {
  const s = Math.max(0, Math.min(storm, 1))
  return {
    vignette: params.vignette + s * 0.12,
    grain: params.grain,
    tint: params.tint,
    tintStrength: params.tintStrength,
    saturation: Math.max(0.15, params.saturation - s * 0.35),
  }
}

export function createGradePass(): ShaderPass {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uTime: { value: 0 },
      uVignette: { value: 0.4 },
      uGrain: { value: 0.08 },
      uTint: { value: new THREE.Color('#C89A5E') },
      uTintStrength: { value: 0.2 },
      uSaturation: { value: 0.85 },
      uResolution: { value: new THREE.Vector2(1, 1) },
    },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
  })
}

export function updateGradePass(
  pass: ShaderPass,
  params: GradeParams,
  time: number,
  resolution?: THREE.Vector2,
): void {
  const u = pass.uniforms as GradeUniforms
  u.uTime.value = time
  u.uVignette.value = params.vignette
  u.uGrain.value = params.grain
  u.uTint.value.set(params.tint)
  u.uTintStrength.value = params.tintStrength
  u.uSaturation.value = params.saturation
  if (resolution) {
    u.uResolution.value.copy(resolution)
  }
}
