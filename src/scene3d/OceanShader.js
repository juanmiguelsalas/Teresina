import * as THREE from 'three';
import { BREAKWATER_SEGMENTS, BREAKWATER_Z } from '../data/gameData.js';

const GRAVITY = 9.8;
const TAU = Math.PI * 2;

const OCEAN_WIDTH = 2400;
const OCEAN_DEPTH = 1800;
const OCEAN_SEG_X = 260;
const OCEAN_SEG_Z = 210;
const OCEAN_OFFSET_Z = -140;

const DEFAULT_AMP = 0.55;
const DEFAULT_FOG_DENSITY = 0.0014;
const INITIAL_BOAT_Z = 6;

// Espectro de 8 olas Gerstner con longitudes inconmensurables, fases y velocidades
// variadas para evitar patrones repetitivos en mar abierto.
export const WAVES = [
  { dx: 0.74, dz: -0.67, steep: 0.055, len: 68.0, phase: 0.35, speed: 0.93 },
  { dx: -0.46, dz: -0.89, steep: 0.065, len: 47.3, phase: 1.72, speed: 1.04 },
  { dx: 0.88, dz: 0.47, steep: 0.085, len: 33.9, phase: 2.91, speed: 0.97 },
  { dx: 0.19, dz: -0.98, steep: 0.095, len: 25.1, phase: 4.18, speed: 1.07 },
  { dx: -0.81, dz: -0.58, steep: 0.095, len: 19.7, phase: 0.94, speed: 0.95 },
  { dx: 0.56, dz: 0.83, steep: 0.090, len: 16.2, phase: 3.56, speed: 1.05 },
  { dx: -0.28, dz: 0.96, steep: 0.085, len: 13.8, phase: 5.23, speed: 1.01 },
  { dx: -0.93, dz: 0.36, steep: 0.080, len: 11.9, phase: 2.14, speed: 1.09 }
];

// Giro global de las olas según el viento (rad). Lo fija WeatherFx.
let waveRot = 0;
export function setWaveRotation(rad) {
  waveRot = rad;
}

// Envolvente de trenes de olas (sets) y curvatura suave de fase compartidos entre JS y GLSL.
function getWaveMod(x, z, t) {
  const g1 = Math.sin(x * 0.023 + z * 0.017 - t * 0.21);
  const g2 = Math.sin(x * -0.014 + z * 0.029 - t * 0.15 + 1.9);
  const env = 1.0 + 0.18 * g1 + 0.12 * g2;

  const warp = 0.42 * Math.sin(x * 0.019 - z * 0.024 + t * 0.11)
    + 0.26 * Math.cos(x * 0.031 + z * 0.013 - t * 0.09);

  return { env, warp };
}

function glslFloat(n) {
  return Number.isInteger(n) ? `${n}.0` : `${n}`;
}

// Genera las llamadas GLSL desde WAVES para mantener GPU y CPU sincronizados.
function buildWaveGlsl(waves) {
  return waves
    .map((w) => (
      `        disp += gerstner(vec2(${glslFloat(w.dx)}, ${glslFloat(w.dz)}), ${glslFloat(w.steep)}, ${glslFloat(w.len)}, ${glslFloat(w.phase)}, ${glslFloat(w.speed)}, p, modData, tang, bino);`
    ))
    .join('\n');
}

// Genera la máscara GLSL de espuma solo sobre los segmentos reales de escollera (respetando pasos navegables).
function buildBreakwaterGlsl(segments) {
  return segments
    .map((s) => `(step(${glslFloat(s.minX - 2)}, vWorldPos.x) * step(vWorldPos.x, ${glslFloat(s.maxX + 2)}))`)
    .join(' + ');
}

function evalGerstnerJS(x, z, t, amp) {
  const cr = Math.cos(waveRot);
  const sr = Math.sin(waveRot);
  const { env, warp } = getWaveMod(x, z, t);

  let dxSum = 0;
  let dySum = 0;
  let dzSum = 0;

  for (let i = 0; i < WAVES.length; i++) {
    const w = WAVES[i];
    const rx = w.dx * cr - w.dz * sr;
    const rz = w.dx * sr + w.dz * cr;
    const invLen = 1 / Math.hypot(rx, rz);
    const dx = rx * invLen;
    const dz = rz * invLen;

    const k = TAU / w.len;
    const c = Math.sqrt(GRAVITY / k) * w.speed;
    const a = (w.steep * amp * env) / k;
    const ph = k * (dx * x + dz * z - c * t) + w.phase + warp;
    const cs = Math.cos(ph);

    dxSum += dx * a * cs;
    dySum += a * Math.sin(ph);
    dzSum += dz * a * cs;
  }

  return { dx: dxSum, y: dySum, dz: dzSum };
}

export function getOceanHeightJS(x, z, t, amp) {
  // 1 iteración de inversión horizontal Gerstner para alinear la altura CPU con la cresta GPU.
  const first = evalGerstnerJS(x, z, t, amp);
  return evalGerstnerJS(x - first.dx, z - first.dz, t, amp).y;
}

export function createOceanSystem(skyUniforms) {
  const uniforms = {
    uTime: { value: 0 },
    uAmp: { value: DEFAULT_AMP },
    uSunDir: skyUniforms.uSunDir,
    uSunColor: skyUniforms.uSunColor,
    uSkyZenith: skyUniforms.uSkyZenith,
    uSkyHorizon: skyUniforms.uSkyHorizon,
    uNightFactor: skyUniforms.uNightFactor,
    uFogDensity: { value: DEFAULT_FOG_DENSITY },
    uBoatPos: { value: new THREE.Vector3(0, 0, INITIAL_BOAT_Z) },
    uBoatHeading: { value: 0 },
    uBoatSpeed: { value: 0 },
    uWaveRot: { value: 0 },
    uMurk: { value: 0 },
    uFoam: { value: 0 },
    uFlash: { value: 0 }
  };

  const geo = new THREE.PlaneGeometry(OCEAN_WIDTH, OCEAN_DEPTH, OCEAN_SEG_X, OCEAN_SEG_Z);
  geo.rotateX(-Math.PI / 2);

  const waveCalls = buildWaveGlsl(WAVES);

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      uniform float uTime;
      uniform float uAmp;
      uniform float uWaveRot;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vCrest;

      // Envolvente de grupos de olas (x) y curvatura de fase (y) para romper líneas rectas.
      vec2 waveMod(vec2 xz, float t) {
        float g1 = sin(xz.x * 0.023 + xz.y * 0.017 - t * 0.21);
        float g2 = sin(xz.x * -0.014 + xz.y * 0.029 - t * 0.15 + 1.9);
        float env = 1.0 + 0.18 * g1 + 0.12 * g2;

        float warp = 0.42 * sin(xz.x * 0.019 - xz.y * 0.024 + t * 0.11)
                   + 0.26 * cos(xz.x * 0.031 + xz.y * 0.013 - t * 0.09);

        return vec2(env, warp);
      }

      vec3 gerstner(vec2 dir, float steep, float len, float phase, float speed, vec3 p, vec2 modData, inout vec3 tang, inout vec3 bino) {
        float k = 6.2831853 / len;
        float c = sqrt(9.8 / k) * speed;
        float cr = cos(uWaveRot);
        float sr = sin(uWaveRot);
        vec2 d = normalize(vec2(dir.x * cr - dir.y * sr, dir.x * sr + dir.y * cr));
        float f = k * (dot(d, p.xz) - c * uTime) + phase + modData.y;
        float a = (steep * uAmp * modData.x) / k;
        float s = sin(f);
        float cs = cos(f);
        float wa = min(k * a, 0.34);

        tang += vec3(-d.x * d.x * wa * s, d.x * wa * cs, -d.x * d.y * wa * s);
        bino += vec3(-d.x * d.y * wa * s, d.y * wa * cs, -d.y * d.y * wa * s);
        return vec3(d.x * a * cs, a * s, d.y * a * cs);
      }

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vec3 p = wp.xyz;
        vec2 modData = waveMod(p.xz, uTime);
        vec3 tang = vec3(1.0, 0.0, 0.0);
        vec3 bino = vec3(0.0, 0.0, 1.0);

        vec3 disp = vec3(0.0);
${waveCalls}

        p += disp;
        vWorldPos = p;
        vNormal = normalize(cross(bino, tang));
        vCrest = disp.y;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyZenith;
      uniform vec3 uSkyHorizon;
      uniform float uFogDensity;
      uniform float uAmp;
      uniform vec3 uBoatPos;
      uniform float uBoatHeading;
      uniform float uBoatSpeed;
      uniform float uWaveRot;
      uniform float uMurk;
      uniform float uNightFactor;
      uniform float uFoam;
      uniform float uFlash;

      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vCrest;

      const mat2 OCT_ROT = mat2(0.80, -0.60, 0.60, 0.80);

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      vec2 rot2d(vec2 v, float a) {
        float c = cos(a);
        float s = sin(a);
        return vec2(v.x * c - v.y * s, v.x * s + v.y * c);
      }

      // Oleaje corto analítico (3-9 m) + micro-rizos rotados con distorsión de dominio.
      float rippleHeight(vec2 xz) {
        vec2 windP = rot2d(xz, -uWaveRot);

        // 3 trenes cortos de marejadilla para evitar aliasing en la malla de vértices.
        float chop = 0.0;
        chop += sin(dot(windP, vec2(0.62, -0.41)) - uTime * 1.95) * 0.24;
        chop += sin(dot(windP, vec2(-0.48, -0.91)) - uTime * 2.48 + 1.7) * 0.16;
        chop += sin(dot(windP, vec2(1.24, 0.78)) - uTime * 3.12 + 3.4) * 0.10;

        // Distorsión lenta del dominio para que los rizos giren de forma orgánica.
        vec2 warp = vec2(
          noise(windP * 0.14 + vec2(uTime * 0.11, -uTime * 0.08)),
          noise(windP * 0.14 + vec2(-uTime * 0.09, uTime * 0.13) + vec2(5.2, 1.3))
        ) - 0.5;

        vec2 p = windP * 0.34 + warp * 1.15;
        float h = 0.0;
        h += noise(p + vec2(uTime * 0.38, -uTime * 0.22)) * 0.44;
        p = OCT_ROT * p * 2.13;
        h += noise(p + vec2(-uTime * 0.46, uTime * 0.35)) * 0.27;
        p = OCT_ROT * p * 2.07;
        h += noise(p + vec2(uTime * 0.63, uTime * 0.41)) * 0.17;
        p = OCT_ROT * p * 1.98;
        h += noise(p + vec2(-uTime * 0.78, -uTime * 0.54)) * 0.12;

        return h + chop * clamp(uAmp, 0.35, 1.4);
      }

      void main() {
        float camDist = length(cameraPosition - vWorldPos);
        float fogFactor = 1.0 - exp(-pow(camDist * uFogDensity, 2.0));
        float detailFade = clamp(1.0 - camDist / 340.0, 0.22, 1.0) * step(fogFactor, 0.96);

        vec3 N = normalize(vNormal);
        if (detailFade > 0.01) {
          float eps = 0.18;
          float h0 = rippleHeight(vWorldPos.xz);
          float hx = rippleHeight(vWorldPos.xz + vec2(eps, 0.0));
          float hz = rippleHeight(vWorldPos.xz + vec2(0.0, eps));
          vec2 grad = vec2(hx - h0, hz - h0) * (1.25 * detailFade);
          N = normalize(vNormal + vec3(-grad.x, 0.0, -grad.y));
        }
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);

        // Transición Beer-Lambert: turquesa costero del Adriático hacia azul profundo mar adentro.
        float offshore = smoothstep(22.0, -145.0, vWorldPos.z);
        vec3 shallowCol = vec3(0.045, 0.25, 0.255);
        vec3 deepCol = vec3(0.011, 0.075, 0.155);
        vec3 waterBase = mix(shallowCol, deepCol, offshore);
        waterBase = mix(waterBase, vec3(0.09, 0.13, 0.14), uMurk * 0.65);

        // Dispersión subsuperficial (SSS) en crestas delgadas a contraluz.
        float sss = pow(max(dot(V, -L + N * 0.58), 0.0), 3.0) * clamp(vCrest * 1.05 + 0.14, 0.0, 1.0);
        waterBase += vec3(0.045, 0.31, 0.27) * sss * 0.88 * (1.0 - uNightFactor * 0.85);

        // Fresnel físico (F0 = 0.02 para agua) + reflejo del cielo.
        float ndv = max(dot(N, V), 0.0);
        float fresnel = 0.02 + 0.98 * pow(1.0 - ndv, 4.8);
        vec3 R = reflect(-V, N);
        vec3 reflCol = mix(uSkyHorizon, uSkyZenith, pow(clamp(R.y, 0.0, 1.0), 0.58));
        vec3 col = mix(waterBase, reflCol, clamp(fresnel * 0.92, 0.0, 0.95));

        // Destello solar (glitter agudo + halo especular amplio).
        vec3 H = normalize(L + V);
        float ndh = max(dot(N, H), 0.0);
        float spec = pow(ndh, 520.0) * 4.5 + pow(ndh, 64.0) * 0.28;
        col += uSunColor * spec * (1.0 - uMurk * 0.8) * (1.0 - uNightFactor * 0.85);

        // Espuma de crestas (whitecaps) modulada por ruido multi-octava rotado.
        vec2 foamUv = vWorldPos.xz * 1.35 + vec2(uTime * 0.18, -uTime * 0.14);
        float foamNoise = noise(foamUv) * 0.62 + noise(OCT_ROT * foamUv * 2.25 + vec2(-uTime * 0.24, uTime * 0.19)) * 0.38;
        float whitecap = smoothstep(0.42 - uFoam * 0.1, 0.95 - uFoam * 0.12, vCrest / max(0.3, uAmp) + (1.0 - N.y) * 2.1 + (foamNoise - 0.5) * 0.28);
        col = mix(col, vec3(0.89, 0.93, 0.95), whitecap * (0.48 + uFoam * 0.18));

        // Espuma de rompiente alineada con la costa real, moli del Uso, escolleras y puertos secundarios.
        float inBellariaMouth = step(-16.0, vWorldPos.x) * step(vWorldPos.x, 16.0);
        float inCesenaticoMouth = step(-436.0, vWorldPos.x) * step(vWorldPos.x, -404.0);
        float inRiminiMouth = step(404.0, vWorldPos.x) * step(vWorldPos.x, 436.0);
        float inAnyMouth = clamp(inBellariaMouth + inCesenaticoMouth + inRiminiMouth, 0.0, 1.0);

        float surfPhase = vWorldPos.x * 0.06 + foamNoise * 3.2;
        float beachWave = 0.5
          + 0.34 * sin(vWorldPos.z * 1.25 - uTime * 1.95 + surfPhase)
          + 0.16 * sin(vWorldPos.z * 2.15 - uTime * 2.85 - surfPhase * 0.7);
        float beachBand = smoothstep(7.5, 0.0, abs(vWorldPos.z + 2.0)) * (1.0 - inAnyMouth);
        float moloBellariaW = smoothstep(3.0, 0.2, abs(vWorldPos.x + 18.5) - 3.6) * step(-74.0, vWorldPos.z) * step(vWorldPos.z, 14.0);
        float moloBellariaE = smoothstep(3.0, 0.2, abs(vWorldPos.x - 18.5) - 3.6) * step(-74.0, vWorldPos.z) * step(vWorldPos.z, 14.0);
        float scoglieraMask = clamp(${buildBreakwaterGlsl(BREAKWATER_SEGMENTS)}, 0.0, 1.0);
        float scoglieraBand = smoothstep(4.2, 0.2, abs(vWorldPos.z - ${glslFloat(BREAKWATER_Z)})) * scoglieraMask;
        float shoreFoam = clamp((beachBand * (0.42 + 0.58 * beachWave) + (moloBellariaW + moloBellariaE) * 0.62 + scoglieraBand * 0.58) * (0.55 + 0.65 * foamNoise), 0.0, 0.85);
        col = mix(col, vec3(0.88, 0.92, 0.94), shoreFoam * 0.75);

        col += vec3(0.55, 0.62, 0.85) * uFlash * (0.25 + fresnel);

        // Estela y bigote de proa del barco.
        vec2 rel = vWorldPos.xz - uBoatPos.xz;
        float cs = cos(uBoatHeading);
        float sn = sin(uBoatHeading);
        vec2 localB = vec2(rel.x * cs - rel.y * sn, rel.x * sn + rel.y * cs);
        float wakeCone = smoothstep(3.8, 0.2, abs(localB.x) - max(0.0, localB.y) * 0.26)
                       * smoothstep(0.0, 4.0, localB.y) * smoothstep(28.0, 3.0, localB.y);
        float bowRing = smoothstep(2.4, 0.6, length(localB * vec2(1.4, 0.42)));
        float wakeFoam = (wakeCone * clamp(uBoatSpeed / 8.0, 0.15, 1.0) + bowRing * 0.28) * (0.65 + 0.45 * foamNoise);
        col = mix(col, vec3(0.87, 0.92, 0.95), clamp(wakeFoam * 0.55, 0.0, 0.65));

        col *= mix(1.0, 0.36, uNightFactor);

        col = mix(col, uSkyHorizon, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 0, OCEAN_OFFSET_Z);
  // Excluido del pase G-buffer de GTAO porque las olas Gerstner se desplazan solo en shader.
  mesh.userData.noGtao = true;
  return { mesh, uniforms };
}
