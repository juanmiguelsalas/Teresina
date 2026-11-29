/**
 * Adriatic Cartapesta water shader.
 *
 * Subdivided sea plane with multi-directional swells, analytical surface
 * normals, Fresnel sky reflection, sun specular glints, and animated foam
 * crests + subtle boat wake.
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
  varying vec3 vNormalDir;
  varying vec3 vViewDir;
  varying float vRadial;

  float waveHeight(vec2 xz, float c, float s, float t) {
    float along = xz.x * c + xz.y * s;
    float across = -xz.x * s + xz.y * c;
    float w1 = sin(along * 1.9 + t * 2.1);
    float w2 = cos(across * 2.7 - t * 1.6) * 0.55;
    float w3 = sin((along + across) * 3.8 + t * 2.9) * 0.25;
    return (w1 + w2 + w3) * uWaveAmp;
  }

  void main() {
    vUv = uv;
    vec3 pos = position;

    float c = cos(uWindAngle);
    float s = sin(uWindAngle);
    vec2 xz = vec2(pos.x, pos.z);

    float h = waveHeight(xz, c, s, uTime);
    float eps = 0.08;
    float hx = waveHeight(xz + vec2(eps, 0.0), c, s, uTime);
    float hz = waveHeight(xz + vec2(0.0, eps), c, s, uTime);

    pos.y += h;
    vCrest = clamp((h / max(uWaveAmp, 0.001) + 1.4) * 0.36, 0.0, 1.0);
    vRadial = length(xz);

    vec3 localNormal = normalize(vec3(h - hx, eps, h - hz));
    vNormalDir = normalize(normalMatrix * localNormal);

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewDir = normalize(-mvPos.xyz);

    gl_Position = projectionMatrix * mvPos;
  }
`

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uWaterColor;
  uniform vec3 uFoamColor;
  uniform float uFoamThreshold;

  varying float vCrest;
  varying vec2 vUv;
  varying vec3 vNormalDir;
  varying vec3 vViewDir;
  varying float vRadial;

  void main() {
    float edgeFade = smoothstep(0.0, 0.07, vUv.x)
                   * smoothstep(1.0, 0.93, vUv.x)
                   * smoothstep(0.0, 0.07, vUv.y)
                   * smoothstep(1.0, 0.93, vUv.y);

    vec3 N = normalize(vNormalDir);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(vec3(0.45, 0.78, 0.42));
    vec3 H = normalize(L + V);

    // Deep trough to sunlit crest gradient
    vec3 deepCol = uWaterColor * 0.68;
    vec3 shallowCol = uWaterColor * 1.24;
    vec3 base = mix(deepCol, shallowCol, vCrest);

    // Fresnel sky reflection + warm sun specular glint
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    vec3 skyTint = mix(uFoamColor, vec3(0.78, 0.88, 0.96), 0.55);
    base = mix(base, skyTint, fresnel * 0.42);

    float spec = pow(max(dot(N, H), 0.0), 44.0);
    base += vec3(1.0, 0.95, 0.84) * spec * 0.55;

    // Subtle animated surface ripple + hull wake ring
    float ripple = sin(vUv.x * 48.0 + uTime * 2.3) * cos(vUv.y * 34.0 - uTime * 1.9);
    float crestFoam = smoothstep(uFoamThreshold, 1.0, vCrest + ripple * 0.05);
    float wakeRing = smoothstep(1.55, 1.1, vRadial)
                   * smoothstep(0.55, 0.95, vRadial)
                   * (0.5 + 0.5 * sin(vRadial * 14.0 - uTime * 3.2));

    float foam = clamp(crestFoam * 0.55 + wakeRing * 0.35, 0.0, 1.0);
    vec3 col = mix(base, uFoamColor, foam);

    gl_FragColor = vec4(col, 0.93 * edgeFade + 0.05);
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
  const geo = new THREE.PlaneGeometry(width, depth, 72, 48)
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
