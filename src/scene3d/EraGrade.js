const GRAIN_SIZE = 200;
const GRAIN_FRAMES = 4;
const GRAIN_OPACITY_GAIN = 1.4;
const GRAIN_INTERVAL_MS = 90;
const BLEND_RATE = 1.5;
const GRADE_EPS = 0.001;

// Etiqueta cromática por era: 1948 sepia/grano → 1989 color vivo y limpio.
const ERA_GRADES = [
  { sepia: 0.28, sat: 0.78, contrast: 1.06, grain: 0.1,  vignette: 0.5,  tint: [255, 244, 224] },
  { sepia: 0.15, sat: 0.9,  contrast: 1.1,  grain: 0.06, vignette: 0.4,  tint: [255, 247, 236] },
  { sepia: 0,    sat: 1.1,  contrast: 1.05, grain: 0.04, vignette: 0.3,  tint: [255, 238, 220] },
  { sepia: 0,    sat: 1.2,  contrast: 1.0,  grain: 0.02, vignette: 0.2,  tint: [238, 246, 255] }
];

const OVERLAY_STYLE = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;';

/**
 * Etalonaje por era usando CSS sobre el canvas WebGL: no toca el
 * pipeline 3D, así que los colores del mar y el cielo no cambian.
 *
 *   canvas (filter: sepia/saturate/contrast)
 *     └─ tinte (multiply) · viñeta · grano animado (overlay)
 */
export class EraGrade {
  constructor(canvas) {
    this.canvas = canvas;
    this.cur = { ...ERA_GRADES[0], tint: [...ERA_GRADES[0].tint] };
    this.target = ERA_GRADES[0];
    this.lastGrain = 0;

    const host = canvas.parentElement;

    this.tintEl = document.createElement('div');
    this.tintEl.style.cssText = OVERLAY_STYLE + 'mix-blend-mode:multiply;';

    this.vignetteEl = document.createElement('div');
    this.vignetteEl.style.cssText = OVERLAY_STYLE;

    // Fotogramas de grano precalculados: se alternan con desplazamientos al azar
    this.grainFrames = Array.from({ length: GRAIN_FRAMES }, () => this.makeGrainFrame());
    this.grainEl = document.createElement('div');
    this.grainEl.style.cssText = OVERLAY_STYLE + `mix-blend-mode:overlay;background-size:${GRAIN_SIZE}px;`;

    host.append(this.tintEl, this.vignetteEl, this.grainEl);
    this.apply();
  }

  setEra(eraIdx) {
    this.target = ERA_GRADES[Math.min(ERA_GRADES.length - 1, Math.max(0, eraIdx))];
  }

  update(dt, now) {
    const k = 1 - Math.exp(-dt * BLEND_RATE);
    let dirty = false;
    ['sepia', 'sat', 'contrast', 'grain', 'vignette'].forEach((key) => {
      const diff = this.target[key] - this.cur[key];
      if (Math.abs(diff) > GRADE_EPS) {
        this.cur[key] += diff * k;
        dirty = true;
      }
    });
    for (let i = 0; i < 3; i++) {
      const diff = this.target.tint[i] - this.cur.tint[i];
      if (Math.abs(diff) > 0.25) {
        this.cur.tint[i] += diff * k;
        dirty = true;
      }
    }
    if (dirty) { this.apply(); }

    if (now - this.lastGrain < GRAIN_INTERVAL_MS || this.cur.grain < 0.015) { return; }
    this.lastGrain = now;
    const frame = this.grainFrames[Math.floor(Math.random() * GRAIN_FRAMES)];
    this.grainEl.style.backgroundImage = `url(${frame})`;
    this.grainEl.style.backgroundPosition = `${Math.floor(Math.random() * GRAIN_SIZE)}px ${Math.floor(Math.random() * GRAIN_SIZE)}px`;
  }

  apply() {
    const c = this.cur;
    this.canvas.style.filter = `sepia(${c.sepia.toFixed(3)}) saturate(${c.sat.toFixed(3)}) contrast(${c.contrast.toFixed(3)})`;
    this.tintEl.style.background = `rgb(${c.tint.map(Math.round).join(',')})`;
    this.vignetteEl.style.background =
      `radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,${c.vignette.toFixed(3)}) 100%)`;
    this.grainEl.style.opacity = Math.min(1, c.grain * GRAIN_OPACITY_GAIN).toFixed(3);
  }

  makeGrainFrame() {
    const c = document.createElement('canvas');
    c.width = c.height = GRAIN_SIZE;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(GRAIN_SIZE, GRAIN_SIZE);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL();
  }

  dispose() {
    this.canvas.style.filter = '';
    this.tintEl.remove();
    this.vignetteEl.remove();
    this.grainEl.remove();
  }
}
