import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const BLEND_RATE = 1.6;
const AO_RADIUS = 0.9;
const AO_SAMPLES = 12;
const AO_INTENSITY = 0.45;
const BLOOM_THRESHOLD = 0.84;
const BLOOM_RADIUS = 0.45;
const BLOOM_DAY = 0.14;
const BLOOM_NIGHT = 0.52;
const GRADE_KEYS = ['sepia', 'sat', 'contrast', 'grain', 'vignette'];

// Etalonaje GPU por era: 1948 sepia/grano → 1989 color vivo y limpio.
const ERA_GRADES = [
  { sepia: 0.26, sat: 0.8,  contrast: 1.06, grain: 0.055, vignette: 0.44, tint: [1.0, 0.96, 0.88] },
  { sepia: 0.14, sat: 0.92, contrast: 1.08, grain: 0.038, vignette: 0.36, tint: [1.0, 0.97, 0.93] },
  { sepia: 0.0,  sat: 1.08, contrast: 1.04, grain: 0.024, vignette: 0.26, tint: [1.0, 0.95, 0.9] },
  { sepia: 0.0,  sat: 1.15, contrast: 1.0,  grain: 0.012, vignette: 0.18, tint: [0.95, 0.98, 1.0] }
];

const EraGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uSepia: { value: ERA_GRADES[0].sepia },
    uSat: { value: ERA_GRADES[0].sat },
    uContrast: { value: ERA_GRADES[0].contrast },
    uGrain: { value: ERA_GRADES[0].grain },
    uVignette: { value: ERA_GRADES[0].vignette },
    uTint: { value: new THREE.Vector3(...ERA_GRADES[0].tint) },
    uTime: { value: 0 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uSepia;
    uniform float uSat;
    uniform float uContrast;
    uniform float uGrain;
    uniform float uVignette;
    uniform vec3 uTint;
    uniform float uTime;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb;

      // Sepia parcial
      vec3 sep = vec3(
        dot(col, vec3(0.393, 0.769, 0.189)),
        dot(col, vec3(0.349, 0.686, 0.168)),
        dot(col, vec3(0.272, 0.534, 0.131))
      );
      col = mix(col, sep, uSepia);

      // Saturación y contraste
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSat);
      col = (col - 0.5) * uContrast + 0.5;
      col *= uTint;

      // Viñeta suave
      float d = distance(vUv, vec2(0.5));
      col *= 1.0 - smoothstep(0.42, 0.92, d) * uVignette;

      // Grano fílmico en GPU
      float g = (rand(vUv * 420.0 + fract(uTime * 11.0)) - 0.5) * uGrain;
      col += g;

      gl_FragColor = vec4(max(col, 0.0), tex.a);
    }
  `
};

// Excluye sprites, océano desplazado y mallas transparentes sin depthWrite del G-buffer de GTAO.
function shouldHideFromGtao(object) {
  if (object.userData?.noGtao) {
    return true;
  }

  if (object.isPoints || object.isLine || object.isSprite) {
    return true;
  }

  const mat = object.material;
  if (!mat) {
    return false;
  }

  if (Array.isArray(mat)) {
    return mat.every((m) => m.transparent && !m.depthWrite);
  }

  return Boolean(mat.transparent && !mat.depthWrite);
}

/**
 * Pipeline WebGL de postprocesado: RenderPass -> UnrealBloomPass -> EraGrade GPU -> OutputPass.
 * Incluye fallback directo a renderer.render si el contexto no soporta EffectComposer.
 */
export class PostProcess {
  constructor(renderer, scene, camera) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.cur = { ...ERA_GRADES[0], tint: [...ERA_GRADES[0].tint] };
    this.target = ERA_GRADES[0];
    this.enabled = false;

    try {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = renderer.getPixelRatio ? renderer.getPixelRatio() : 1;
      const bw = Math.max(1, Math.round(w * dpr));
      const bh = Math.max(1, Math.round(h * dpr));
      this.composer = new EffectComposer(renderer);
      this.renderPass = new RenderPass(scene, camera);
      this.composer.addPass(this.renderPass);

      // Oclusión ambiental en pantalla para dar volumen a uniones de casco, cubierta y muelles.
      this.gtaoPass = new GTAOPass(scene, camera, bw, bh);
      this.gtaoPass.output = GTAOPass.OUTPUT.Default;
      this.gtaoPass.blendIntensity = AO_INTENSITY;
      this.gtaoPass.updateGtaoMaterial({
        radius: AO_RADIUS,
        distanceExponent: 1.5,
        thickness: 1.0,
        scale: 1.0,
        samples: AO_SAMPLES,
        distanceFallOff: 1.0
      });
      this.gtaoPass.overrideVisibility = () => {
        const cache = this.gtaoPass._visibilityCache;

        this.scene.traverse((object) => {
          cache.set(object, object.visible);
          if (shouldHideFromGtao(object)) {
            object.visible = false;
          }
        });
      };
      this.composer.addPass(this.gtaoPass);

      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(bw, bh), BLOOM_DAY, BLOOM_RADIUS, BLOOM_THRESHOLD);
      this.composer.addPass(this.bloomPass);

      this.gradePass = new ShaderPass(EraGradeShader);
      this.composer.addPass(this.gradePass);

      this.outputPass = new OutputPass();
      this.composer.addPass(this.outputPass);
      this.enabled = true;
    } catch (e) {
      this.composer = null;
      this.enabled = false;
    }
  }

  setEra(eraIdx) {
    this.target = ERA_GRADES[Math.min(ERA_GRADES.length - 1, Math.max(0, eraIdx))];
  }

  setSize(w, h) {
    if (this.composer) {
      this.composer.setSize(w, h);
    }
  }

  render(dt, t, lamps) {
    if (!this.enabled || !this.composer) {
      this.renderer.render(this.scene, this.camera);
      return;
    }

    const k = 1 - Math.exp(-dt * BLEND_RATE);
    for (let i = 0; i < GRADE_KEYS.length; i++) {
      const key = GRADE_KEYS[i];
      this.cur[key] += (this.target[key] - this.cur[key]) * k;
    }
    for (let i = 0; i < 3; i++) {
      this.cur.tint[i] += (this.target.tint[i] - this.cur.tint[i]) * k;
    }

    const u = this.gradePass.uniforms;
    u.uSepia.value = this.cur.sepia;
    u.uSat.value = this.cur.sat;
    u.uContrast.value = this.cur.contrast;
    u.uGrain.value = this.cur.grain;
    u.uVignette.value = this.cur.vignette;
    u.uTint.value.set(this.cur.tint[0], this.cur.tint[1], this.cur.tint[2]);
    u.uTime.value = t;

    this.bloomPass.strength = BLOOM_DAY + (BLOOM_NIGHT - BLOOM_DAY) * lamps;
    this.composer.render();
  }

  dispose() {
    this.renderPass?.dispose?.();
    this.gtaoPass?.dispose?.();
    this.bloomPass?.dispose?.();
    this.gradePass?.dispose?.();
    this.outputPass?.dispose?.();
    this.composer?.dispose?.();
  }
}
