import * as THREE from 'three';

export function createSkyDome() {
  const uniforms = {
    uSunDir: { value: new THREE.Vector3(0.5, 0.5, 0.3).normalize() },
    uSkyZenith: { value: new THREE.Color(0x2867a1) },
    uSkyHorizon: { value: new THREE.Color(0xc5dce8) },
    uSunColor: { value: new THREE.Color(0xfff1cc) },
    uNightFactor: { value: 0.0 },
    uTime: { value: 0.0 }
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
      varying vec3 vWorldDir;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
                   mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(uSkyHorizon, uSkyZenith, pow(h, 0.52));

        if (dir.y > 0.02) {
          vec2 uv = dir.xz / (dir.y + 0.18) * 1.4 + vec2(uTime * 0.012, uTime * 0.005);
          float n = noise(uv) * 0.6 + noise(uv * 2.3) * 0.4;
          float cloud = smoothstep(0.54, 0.82, n) * smoothstep(0.02, 0.28, dir.y);
          vec3 cloudCol = mix(vec3(0.95, 0.94, 0.92), uSkyHorizon * 1.05, 0.35);
          cloudCol = mix(cloudCol, vec3(0.14, 0.17, 0.25), uNightFactor * 0.85);
          col = mix(col, cloudCol, cloud * 0.55);
        }

        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunDot, 16.0) * 0.42;
        col += uSunColor * smoothstep(0.9988, 0.9996, sunDot) * 2.2;

        if (uNightFactor > 0.1 && dir.y > 0.08) {
          float s = hash(floor(dir.xz * 260.0 / (dir.y + 0.3)));
          if (s > 0.9965) col += vec3(0.9, 0.94, 1.0) * uNightFactor * smoothstep(0.08, 0.35, dir.y);
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(850, 32, 20), mat);
  return { mesh, uniforms };
}