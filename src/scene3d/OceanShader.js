import * as THREE from 'three';

export const WAVES = [
  { dx: 0.72, dz: -0.69, steep: 0.22, len: 28.0 },
  { dx: -0.52, dz: -0.85, steep: 0.18, len: 17.5 },
  { dx: 0.91, dz: 0.41, steep: 0.14, len: 10.5 },
  { dx: -0.25, dz: 0.96, steep: 0.11, len: 6.2 }
];

// Giro global de las olas según el viento (rad). Lo fija WeatherFx.
let waveRot = 0;
export function setWaveRotation(rad) { waveRot = rad; }

export function getOceanHeightJS(x, z, t, amp) {
  const cr = Math.cos(waveRot), sr = Math.sin(waveRot);
  let y = 0;
  for (let i = 0; i < WAVES.length; i++) {
    const w = WAVES[i];
    const rx = w.dx * cr - w.dz * sr;
    const rz = w.dx * sr + w.dz * cr;
    const invLen = 1 / Math.hypot(rx, rz);
    const dx = rx * invLen;
    const dz = rz * invLen;
    const k = (2 * Math.PI) / w.len;
    const c = Math.sqrt(9.8 / k);
    const a = (w.steep * amp) / k;
    y += a * Math.sin(k * (dx * x + dz * z - c * t));
  }
  return y;
}

export function createOceanSystem(skyUniforms) {
  const uniforms = {
    uTime: { value: 0 },
    uAmp: { value: 0.55 },
    uSunDir: skyUniforms.uSunDir,
    uSunColor: skyUniforms.uSunColor,
    uSkyZenith: skyUniforms.uSkyZenith,
    uSkyHorizon: skyUniforms.uSkyHorizon,
    uNightFactor: skyUniforms.uNightFactor,
    uFogDensity: { value: 0.0014 },
    uBoatPos: { value: new THREE.Vector3(0, 0, 6) },
    uBoatHeading: { value: 0 },
    uBoatSpeed: { value: 0 },
    uWaveRot: { value: 0 },
    uMurk: { value: 0 },
    uFoam: { value: 0 },
    uFlash: { value: 0 }
  };

  const geo = new THREE.PlaneGeometry(2400, 1800, 220, 180);
  geo.rotateX(-Math.PI / 2);

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      uniform float uTime;
      uniform float uAmp;
      uniform float uWaveRot;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vCrest;

      vec3 gerstner(vec2 dir, float steep, float len, vec3 p, inout vec3 tang, inout vec3 bino) {
        float k = 6.2831853 / len;
        float c = sqrt(9.8 / k);
        float cr = cos(uWaveRot); float sr = sin(uWaveRot);
        vec2 d = normalize(vec2(dir.x * cr - dir.y * sr, dir.x * sr + dir.y * cr));
        float f = k * (dot(d, p.xz) - c * uTime);
        float a = (steep * uAmp) / k;
        float s = sin(f); float cs = cos(f);
        float wa = k * a;
        tang += vec3(-d.x * d.x * wa * s, d.x * wa * cs, -d.x * d.y * wa * s);
        bino += vec3(-d.x * d.y * wa * s, d.y * wa * cs, -d.y * d.y * wa * s);
        return vec3(d.x * a * cs, a * s, d.y * a * cs);
      }

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vec3 p = wp.xyz;
        vec3 tang = vec3(1.0, 0.0, 0.0);
        vec3 bino = vec3(0.0, 0.0, 1.0);

        vec3 disp = vec3(0.0);
        disp += gerstner(vec2(0.72, -0.69), 0.22, 28.0, p, tang, bino);
        disp += gerstner(vec2(-0.52, -0.85), 0.18, 17.5, p, tang, bino);
        disp += gerstner(vec2(0.91, 0.41), 0.14, 10.5, p, tang, bino);
        disp += gerstner(vec2(-0.25, 0.96), 0.11, 6.2, p, tang, bino);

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
      uniform float uMurk;
      uniform float uNightFactor;
      uniform float uFoam;
      uniform float uFlash;

      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vCrest;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }

      // Altura de micro-oleaje en 4 octavas rotadas para brillo especular fino.
      float rippleHeight(vec2 xz) {
        float h = 0.0;
        h += noise(xz * 0.38 + vec2(uTime * 0.42, -uTime * 0.28)) * 0.50;
        h += noise(xz * 0.86 + vec2(-uTime * 0.34, uTime * 0.47)) * 0.28;
        h += noise(xz * 1.95 + vec2(uTime * 0.61, uTime * 0.38)) * 0.14;
        h += noise(xz * 4.10 + vec2(-uTime * 0.72, -uTime * 0.51)) * 0.08;
        return h;
      }

      void main() {
        float camDist = length(cameraPosition - vWorldPos);
        float detailFade = clamp(1.0 - camDist / 340.0, 0.22, 1.0);

        float eps = 0.18;
        float h0 = rippleHeight(vWorldPos.xz);
        float hx = rippleHeight(vWorldPos.xz + vec2(eps, 0.0));
        float hz = rippleHeight(vWorldPos.xz + vec2(0.0, eps));
        vec2 grad = vec2(hx - h0, hz - h0) * (1.25 * detailFade);

        vec3 N = normalize(vNormal + vec3(-grad.x, 0.0, -grad.y));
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

        // Espuma de crestas (whitecaps) modulada por ruido fino.
        float foamNoise = noise(vWorldPos.xz * 1.6 + vec2(uTime * 0.2, -uTime * 0.15));
        float whitecap = smoothstep(0.42 - uFoam * 0.1, 0.95 - uFoam * 0.12, vCrest / max(0.3, uAmp) + (1.0 - N.y) * 2.1 + (foamNoise - 0.5) * 0.25);
        col = mix(col, vec3(0.89, 0.93, 0.95), whitecap * (0.48 + uFoam * 0.18));

        // Espuma de rompiente alineada con la costa real, moli del Uso, escolleras y puertos secundarios.
        float inBellariaMouth = step(-16.0, vWorldPos.x) * step(vWorldPos.x, 16.0);
        float inCesenaticoMouth = step(-436.0, vWorldPos.x) * step(vWorldPos.x, -404.0);
        float inRiminiMouth = step(404.0, vWorldPos.x) * step(vWorldPos.x, 436.0);
        float inAnyMouth = clamp(inBellariaMouth + inCesenaticoMouth + inRiminiMouth, 0.0, 1.0);

        float beachWave = sin(vWorldPos.z * 1.35 - uTime * 2.1 + foamNoise * 3.0) * 0.5 + 0.5;
        float beachBand = smoothstep(7.5, 0.0, abs(vWorldPos.z + 2.0)) * (1.0 - inAnyMouth);
        float moloBellariaW = smoothstep(3.0, 0.2, abs(vWorldPos.x + 18.5) - 3.6) * step(-74.0, vWorldPos.z) * step(vWorldPos.z, 14.0);
        float moloBellariaE = smoothstep(3.0, 0.2, abs(vWorldPos.x - 18.5) - 3.6) * step(-74.0, vWorldPos.z) * step(vWorldPos.z, 14.0);
        float scoglieraBand = smoothstep(4.2, 0.2, abs(vWorldPos.z + 46.0)) * step(38.0, abs(vWorldPos.x)) * step(abs(vWorldPos.x), 382.0);
        float shoreFoam = clamp((beachBand * (0.42 + 0.58 * beachWave) + (moloBellariaW + moloBellariaE) * 0.62 + scoglieraBand * 0.58) * (0.55 + 0.65 * foamNoise), 0.0, 0.85);
        col = mix(col, vec3(0.88, 0.92, 0.94), shoreFoam * 0.75);

        col += vec3(0.55, 0.62, 0.85) * uFlash * (0.25 + fresnel);

        // Estela y bigote de proa del barco.
        vec2 rel = vWorldPos.xz - uBoatPos.xz;
        float cs = cos(uBoatHeading); float sn = sin(uBoatHeading);
        vec2 localB = vec2(rel.x * cs - rel.y * sn, rel.x * sn + rel.y * cs);
        float wakeCone = smoothstep(3.8, 0.2, abs(localB.x) - max(0.0, localB.y) * 0.26)
                       * smoothstep(0.0, 4.0, localB.y) * smoothstep(28.0, 3.0, localB.y);
        float bowRing = smoothstep(2.4, 0.6, length(localB * vec2(1.4, 0.42)));
        float wakeFoam = (wakeCone * clamp(uBoatSpeed / 8.0, 0.15, 1.0) + bowRing * 0.28) * (0.65 + 0.45 * foamNoise);
        col = mix(col, vec3(0.87, 0.92, 0.95), clamp(wakeFoam * 0.55, 0.0, 0.65));

        col *= mix(1.0, 0.36, uNightFactor);

        float fogFactor = 1.0 - exp(-pow(camDist * uFogDensity, 2.0));
        col = mix(col, uSkyHorizon, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 0, -140);
  return { mesh, uniforms };
}
