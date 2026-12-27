import * as THREE from 'three';

export function createSkyDome() {
  const uniforms = {
    uSunDir: { value: new THREE.Vector3(0.5, 0.5, 0.3).normalize() },
    uSkyZenith: { value: new THREE.Color(0x2867a1) },
    uSkyHorizon: { value: new THREE.Color(0xc5dce8) },
    uSunColor: { value: new THREE.Color(0xfff1cc) },
    uNightFactor: { value: 0.0 },
    uTime: { value: 0.0 },
    uMoonDir: { value: new THREE.Vector3(-0.6, 0.55, 0.3).normalize() },
    uOvercast: { value: 0.0 },
    uFlash: { value: 0.0 }
  };

  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform vec3 uSkyZenith;
      uniform vec3 uSkyHorizon;
      uniform vec3 uSunColor;
      uniform float uNightFactor;
      uniform float uTime;
      uniform vec3 uMoonDir;
      uniform float uOvercast;
      uniform float uFlash;
      varying vec3 vWorldDir;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = rot * p * 2.05 + vec2(17.1, 31.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        vec3 sunDir = normalize(uSunDir);
        float h = clamp(dir.y, 0.0, 1.0);

        // Gradiente Rayleigh + calima cálida en el horizonte hacia el sol
        vec3 col = mix(uSkyHorizon, uSkyZenith, pow(h, 0.48));
        float sunDot = max(dot(dir, sunDir), 0.0);
        float horizonGlow = pow(1.0 - h, 4.5) * pow(sunDot, 2.2) * (1.0 - uNightFactor * 0.85) * (1.0 - uOvercast * 0.7);
        col += uSunColor * horizonGlow * 0.35;

        // Nubes fBm en 4 octavas con borde plateado hacia el sol y base sombreada
        if (dir.y > 0.015) {
          vec2 uv = dir.xz / (dir.y + 0.16) * 1.15 + vec2(uTime * 0.009, uTime * 0.004);
          float n = fbm(uv);
          float nSun = fbm(uv + sunDir.xz * 0.16);
          float cover = 0.52 - uOvercast * 0.28;
          float cloud = smoothstep(cover, cover + 0.26, n) * smoothstep(0.015, 0.22, dir.y);
          float selfShadow = clamp((n - nSun) * 2.2 + 0.55, 0.25, 1.0);

          vec3 cloudLit = mix(vec3(0.98, 0.96, 0.92), uSunColor, 0.32);
          vec3 cloudDark = mix(uSkyHorizon * 0.72, vec3(0.32, 0.37, 0.45), 0.45);
          vec3 cloudCol = mix(cloudDark, cloudLit, selfShadow);

          float silver = pow(sunDot, 10.0) * (1.0 - cloud * 0.55) * (1.0 - uOvercast * 0.7);
          cloudCol += uSunColor * silver * 0.65;

          cloudCol = mix(cloudCol, vec3(0.24, 0.27, 0.32), uOvercast * 0.78);
          cloudCol = mix(cloudCol, vec3(0.11, 0.14, 0.22), uNightFactor * 0.88);

          col = mix(col, cloudCol, cloud * (0.68 + uOvercast * 0.28));
          col += vec3(0.7, 0.76, 1.0) * uFlash * (0.25 + cloud * 0.85);
        }

        float lum = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(col, vec3(lum) * 0.84, uOvercast * 0.55);

        float sunVis = 1.0 - uOvercast * 0.85;
        col += uSunColor * pow(sunDot, 18.0) * 0.44 * sunVis;
        col += uSunColor * smoothstep(0.9989, 0.9996, sunDot) * 2.5 * sunVis;

        float moonDot = max(dot(dir, normalize(uMoonDir)), 0.0);
        col += vec3(0.55, 0.62, 0.8) * pow(moonDot, 60.0) * 0.35 * uNightFactor * (1.0 - uOvercast);
        col += vec3(0.95, 0.97, 1.0) * smoothstep(0.9993, 0.9997, moonDot) * 1.6 * uNightFactor * (1.0 - uOvercast);

        if (uNightFactor > 0.1 && dir.y > 0.08) {
          float s = hash(floor(dir.xz * 260.0 / (dir.y + 0.3)));
          if (s > 0.9965) {
            col += vec3(0.9, 0.94, 1.0) * uNightFactor * smoothstep(0.08, 0.35, dir.y);
          }
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(850, 36, 24), mat);
  return { mesh, uniforms };
}
