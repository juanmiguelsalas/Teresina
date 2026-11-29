/**
 * Stylized Cartapesta wave shader.
 *
 * Displaces a subdivided sea plane with two directional swells whose amplitude
 * and chop scale with wind strength and sortie tension, while keeping a crisp
 * paper-and-clay look with subtle foam crests.
 */

import * as THREE from 'three'
import type { Wind } from '../core/types.js'
import { windDirectionToRadians } from '../core/types.js'

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWaveAmp;
  uniform float uWindAngle;

  varying float vCrest;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;

    float c = cos(uWindAngle);
    float s = sin(uWindAngle);
    float along = pos.x * c + pos.z * s;
    float across = -pos.x * s + pos.z * c;

    float w1 = sin(along * 1.9 + uTime * 2.1);
    float w2 = cos(across * 2.7 - uTime * 1.6) * 0.55;
    float height = (w1 + w2) * uWaveAmp;

    pos.y += height;
    vCrest = clamp((w1 + w2 + 1.0) * 0.5, 0.0, 1.0);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`

const FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uWaterColor;
  uniform vec3 uFoamColor;
  uniform float uFoamThreshold;

  varying float vCrest;
  varying vec2 vUv;

  void main() {
    float edgeFade = smoothstep(0.0, 0.08, vUv.x)
                   * smoothstep(1.0, 0.92, vUv.x)
                   * smoothstep(0.0, 0.08, vUv.y)
                   * smoothstep(1.0, 0.92, vUv.y);

    float foam = smoothstep(uFoamThreshold, 1.0, vCrest);
    vec3 base = mix(uWaterColor * 0.86, uWaterColor * 1.12, vCrest);
    vec3 col = mix(base, uFoamColor, foam * 0.45);

    gl_FragColor = vec4(col, 0.94 * edgeFade + 0.06);
  }
`

export interface WaterUniforms {
  [uniform: string]: THREE.IUniform<unknown>
  uTime: THREE.IUniform<number>
  uWaveAmp: THREE.IUniform<number>
  uWindAngle: THREE.IUniform<number>
  uWaterColor: THREE.IUniform<THREE.Color>
  uFoamColor: THREE.IUniform<THREE.Color>
  uFoamThreshold: THREE.IUniform<number>
}

export function createWaterMaterial(waterHex: string, foamHex: string): THREE.ShaderMaterial {
  const uniforms: WaterUniforms = {
    uTime: { value: 0 },
    uWaveAmp: { value: 0.045 },
    uWindAngle: { value: 0 },
    uWaterColor: { value: new THREE.Color(waterHex) },
    uFoamColor: { value: new THREE.Color(foamHex) },
    uFoamThreshold: { value: 0.78 },
  }

  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent: true,
    side: THREE.DoubleSide,
  })
}

export function makeAnimatedSea(
  waterHex: string,
  foamHex: string,
  width = 8,
  depth = 5,
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, depth, 32, 20)
  geo.rotateX(-Math.PI / 2)

  const mat = createWaterMaterial(waterHex, foamHex)
  const mesh = new THREE.Mesh(geo, mat)
  mesh.name = 'cartapesta-sea'
  mesh.receiveShadow = true

  return mesh
}

export function updateWaterShader(
  mat: THREE.ShaderMaterial,
  elapsed: number,
  wind?: Wind,
  tension = 0,
): void {
  const u = mat.uniforms as WaterUniforms
  u.uTime.value = elapsed

  const strength = wind?.strength ?? 1
  const stormBoost = Math.min(tension / 10, 1) * 0.05
  u.uWaveAmp.value = 0.025 + strength * 0.028 + stormBoost
  u.uWindAngle.value = wind ? windDirectionToRadians(wind.direction) : 0
  u.uFoamThreshold.value = Math.max(0.55, 0.85 - strength * 0.06 - tension * 0.015)
}
