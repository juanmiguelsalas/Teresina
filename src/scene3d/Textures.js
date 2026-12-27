import * as THREE from 'three';
import { HERALDRY_COLORS } from '../data/gameData.js';

const TEX_SIZE = 512;
const SURFACE_TEX_SIZE = 256;
const BUMP_SIZE = 256;
const ANISO_LEVEL = 8;
const NORMAL_CHANNEL_BIAS = 127.5;

// Generador pseudoaleatorio determinista para texturas reproducibles entre sesiones.
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Hash entero tileable en [0..1] para ruido sin costuras.
function tileHash(x, y, period, seed) {
  const px = ((x % period) + period) % period;
  const py = ((y % period) + period) % period;
  let n = (px * 374761393 + py * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

// Ruido de valor 2D suave y perfectamente periódico.
function tileNoise(u, v, period, seed) {
  const x = u * period;
  const y = v * period;
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const sx = xf * xf * (3 - 2 * xf);
  const sy = yf * yf * (3 - 2 * yf);

  const n00 = tileHash(xi, yi, period, seed);
  const n10 = tileHash(xi + 1, yi, period, seed);
  const n01 = tileHash(xi, yi + 1, period, seed);
  const n11 = tileHash(xi + 1, yi + 1, period, seed);

  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

// fBm tileable de varias octavas para microrelieve orgánico.
function tileFbm(u, v, basePeriod, octaves, seed) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let period = basePeriod;

  for (let i = 0; i < octaves; i++) {
    sum += tileNoise(u, v, period, seed + i * 31) * amp;
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  return sum / norm;
}

function configureMap(tex, isColor, repX = 1, repY = 1) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.anisotropy = ANISO_LEVEL;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

// Convierte un mapa de alturas [0..1] en mapa de normales tangent-space vía filtro Sobel.
function heightToNormal(height, size, strength, repX = 1, repY = 1) {
  const data = new Uint8Array(size * size * 4);
  const at = (x, y) => height[((y + size) % size) * size + ((x + size) % size)];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = at(x - 1, y - 1);
      const t = at(x, y - 1);
      const tr = at(x + 1, y - 1);
      const l = at(x - 1, y);
      const r = at(x + 1, y);
      const bl = at(x - 1, y + 1);
      const b = at(x, y + 1);
      const br = at(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const inv = 1 / Math.hypot(dx, dy, dz);

      const idx = (y * size + x) * 4;
      data[idx] = Math.round((-dx * inv + 1) * NORMAL_CHANNEL_BIAS);
      data[idx + 1] = Math.round((-dy * inv + 1) * NORMAL_CHANNEL_BIAS);
      data[idx + 2] = Math.round((dz * inv + 1) * NORMAL_CHANNEL_BIAS);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  return configureMap(tex, false, repX, repY);
}

// Mapea alturas [0..1] a rugosidad lineal [minR..maxR] para variación especular realista.
function heightToRough(height, size, minR, maxR, repX = 1, repY = 1) {
  const data = new Uint8Array(size * size * 4);
  const span = maxR - minR;

  for (let i = 0; i < height.length; i++) {
    const v = Math.max(0, Math.min(255, Math.round((minR + (1 - height[i]) * span) * 255)));
    const idx = i * 4;
    data[idx] = v;
    data[idx + 1] = v;
    data[idx + 2] = v;
    data[idx + 3] = 255;
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  return configureMap(tex, false, repX, repY);
}

function makeWoodPBR(baseHex, darkHex, plankCount, seed) {
  const size = TEX_SIZE;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const base = new THREE.Color(baseHex);
  const dark = new THREE.Color(darkHex);
  const img = ctx.createImageData(size, size);
  const height = new Float32Array(size * size);
  const ph = size / plankCount;
  const rand = makeRng(seed);

  const plankTone = [];
  for (let p = 0; p < plankCount; p++) {
    plankTone.push(0.88 + rand() * 0.24);
  }

  for (let y = 0; y < size; y++) {
    const pIdx = Math.floor(y / ph) % plankCount;
    const localY = (y % ph) / ph;
    const seamDist = Math.min(localY, 1 - localY);
    const seamMask = seamDist < 0.045 ? seamDist / 0.045 : 1.0;
    const tone = plankTone[pIdx];

    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const warp = tileFbm(u, v + pIdx * 0.17, 4, 3, seed + 11) * 0.22;
      const grain = Math.sin((v * plankCount * 9.5 + warp * 14.0) * Math.PI * 2) * 0.5 + 0.5;
      const fine = tileFbm(u * 2, v * 0.5, 16, 3, seed + 37);
      const fiber = grain * 0.55 + fine * 0.45;

      const hVal = (0.35 + fiber * 0.55) * (0.2 + 0.8 * seamMask);
      height[y * size + x] = hVal;

      const mixK = (1 - fiber) * 0.55;
      const seamDark = 0.25 + 0.75 * seamMask;
      const r = (base.r * (1 - mixK) + dark.r * mixK) * tone * seamDark;
      const g = (base.g * (1 - mixK) + dark.g * mixK) * tone * seamDark;
      const b = (base.b * (1 - mixK) + dark.b * mixK) * tone * seamDark;

      const idx = (y * size + x) * 4;
      img.data[idx] = Math.min(255, Math.round(r * 255));
      img.data[idx + 1] = Math.min(255, Math.round(g * 255));
      img.data[idx + 2] = Math.min(255, Math.round(b * 255));
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Cabezas de clavos de calafateo en los extremos de cada tabla.
  ctx.fillStyle = '#24180f';
  for (let p = 0; p < plankCount; p++) {
    const y0 = p * ph;
    for (let nx = 32; nx < size; nx += 128) {
      ctx.beginPath();
      ctx.arc(nx, y0 + 8, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(nx, y0 + ph - 8, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const map = configureMap(new THREE.CanvasTexture(c), true);
  const normalMap = heightToNormal(height, size, 2.4);
  const roughnessMap = heightToRough(height, size, 0.58, 0.94);

  return { map, bumpMap: roughnessMap, normalMap, roughnessMap };
}

function makeMasonryPBR(c1Hex, c2Hex, cols, rows, seed, repX, repY, strength) {
  const size = TEX_SIZE;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const height = new Float32Array(size * size);

  const c1 = new THREE.Color(c1Hex);
  const c2 = new THREE.Color(c2Hex);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const rowF = v * rows;
    const rowIdx = Math.floor(rowF);
    const localV = rowF - rowIdx;

    for (let x = 0; x < size; x++) {
      const u = x / size;
      const offset = (rowIdx % 2) * 0.5;
      const colF = u * cols + offset;
      const colIdx = Math.floor(colF);
      const localU = colF - colIdx;

      const mortarU = Math.min(localU, 1 - localU);
      const mortarV = Math.min(localV, 1 - localV);
      const edge = Math.min(mortarU * 14, mortarV * 10);
      const blockMask = Math.max(0, Math.min(1, (edge - 0.35) / 0.55));

      const blockTint = 0.84 + tileHash(colIdx, rowIdx, cols * 2, seed) * 0.32;
      const grain = tileFbm(u, v, 12, 4, seed + 53);
      const weather = tileFbm(u, v, 4, 3, seed + 97);

      const hVal = blockMask * (0.58 + grain * 0.34) + (1 - blockMask) * (0.12 + grain * 0.12);
      height[y * size + x] = hVal;

      const shade = blockTint * (0.86 + weather * 0.24);
      const r = (c2.r * (1 - blockMask) + c1.r * blockMask * shade) * (0.88 + grain * 0.2);
      const g = (c2.g * (1 - blockMask) + c1.g * blockMask * shade) * (0.88 + grain * 0.2);
      const b = (c2.b * (1 - blockMask) + c1.b * blockMask * shade) * (0.88 + grain * 0.2);

      const idx = (y * size + x) * 4;
      img.data[idx] = Math.min(255, Math.round(r * 255));
      img.data[idx + 1] = Math.min(255, Math.round(g * 255));
      img.data[idx + 2] = Math.min(255, Math.round(b * 255));
      img.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const map = configureMap(new THREE.CanvasTexture(c), true, repX, repY);
  const normalMap = heightToNormal(height, size, strength, repX, repY);
  const roughnessMap = heightToRough(height, size, 0.72, 0.98, repX, repY);
  return { map, normalMap, roughnessMap };
}

// Teja mediterránea curva (coppi) con canales verticales y solapes horizontales.
function makeRoofTilePBR(seed, repX, repY) {
  const size = TEX_SIZE;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const height = new Float32Array(size * size);

  const base = new THREE.Color('#9c472c');
  const dark = new THREE.Color('#4f1f13');
  const cols = 14;
  const rows = 9;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const rowF = v * rows;
    const rowIdx = Math.floor(rowF);
    const localV = rowF - rowIdx;

    for (let x = 0; x < size; x++) {
      const u = x / size;
      const colF = u * cols;
      const colIdx = Math.floor(colF);
      const localU = colF - colIdx;

      // Perfil semicilíndrico del coppo + escalón de solape entre filas.
      const arch = Math.sin(localU * Math.PI);
      const lap = 0.45 + 0.55 * (1 - localV);
      const lipShadow = localV < 0.08 ? 0.55 + (localV / 0.08) * 0.45 : 1.0;
      const grain = tileFbm(u, v, 16, 3, seed + 19);
      const tileVar = 0.8 + tileHash(colIdx, rowIdx, 32, seed) * 0.36;

      const hVal = Math.min(1, arch * 0.75 * lap + grain * 0.18);
      height[y * size + x] = hVal;

      const mixK = (1 - arch) * 0.45 + (1 - lipShadow) * 0.5;
      const r = (base.r * (1 - mixK) + dark.r * mixK) * tileVar * (0.9 + grain * 0.16);
      const g = (base.g * (1 - mixK) + dark.g * mixK) * tileVar * (0.9 + grain * 0.16);
      const b = (base.b * (1 - mixK) + dark.b * mixK) * tileVar * (0.9 + grain * 0.16);

      const idx = (y * size + x) * 4;
      img.data[idx] = Math.min(255, Math.round(r * 255));
      img.data[idx + 1] = Math.min(255, Math.round(g * 255));
      img.data[idx + 2] = Math.min(255, Math.round(b * 255));
      img.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const map = configureMap(new THREE.CanvasTexture(c), true, repX, repY);
  const normalMap = heightToNormal(height, size, 3.8, repX, repY);
  const roughnessMap = heightToRough(height, size, 0.68, 0.96, repX, repY);
  return { map, normalMap, roughnessMap };
}

// Superficies naturales (estuco, arena con ondas, pradera costera, corteza, roca, calzada).
function makeSurfacePBR(cfg) {
  const size = SURFACE_TEX_SIZE;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const height = new Float32Array(size * size);

  const cA = new THREE.Color(cfg.colorA);
  const cB = new THREE.Color(cfg.colorB);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const f1 = tileFbm(u * cfg.scaleX, v * cfg.scaleY, cfg.period, 4, cfg.seed);
      const f2 = tileFbm(u, v, cfg.period * 2, 3, cfg.seed + 71);
      let hVal = f1 * 0.7 + f2 * 0.3;

      if (cfg.rippleAmp) {
        const wave = Math.sin((v * cfg.rippleFreq + f1 * 0.65) * Math.PI * 2) * 0.5 + 0.5;
        hVal = hVal * (1 - cfg.rippleAmp) + wave * cfg.rippleAmp;
      }

      height[y * size + x] = hVal;
      const t = Math.max(0, Math.min(1, hVal));
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.min(255, Math.round((cA.r * (1 - t) + cB.r * t) * 255));
      img.data[idx + 1] = Math.min(255, Math.round((cA.g * (1 - t) + cB.g * t) * 255));
      img.data[idx + 2] = Math.min(255, Math.round((cA.b * (1 - t) + cB.b * t) * 255));
      img.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const map = configureMap(new THREE.CanvasTexture(c), true, cfg.repX, cfg.repY);
  const normalMap = heightToNormal(height, size, cfg.normalStrength, cfg.repX, cfg.repY);
  const roughnessMap = heightToRough(height, size, cfg.minRough, cfg.maxRough, cfg.repX, cfg.repY);
  return { map, normalMap, roughnessMap };
}

function makeCanvasBump() {
  const b = document.createElement('canvas');
  b.width = BUMP_SIZE;
  b.height = BUMP_SIZE;
  const ctx = b.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, BUMP_SIZE, BUMP_SIZE);
  ctx.strokeStyle = '#9a9a9a';
  ctx.lineWidth = 1;
  for (let i = 0; i < BUMP_SIZE; i += 4) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, BUMP_SIZE);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(BUMP_SIZE, i);
    ctx.stroke();
  }
  return configureMap(new THREE.CanvasTexture(b), false);
}

export function createPBRTextures() {
  const oakTex = makeWoodPBR('#5e371c', '#2c1709', 10, 101);
  const larchTex = makeWoodPBR('#b68b57', '#6c4923', 12, 202);
  const stonePBR = makeMasonryPBR('#9a8f7b', '#5d5547', 8, 8, 303, 4, 1.5, 3.2);
  const brickPBR = makeMasonryPBR('#9d4e34', '#6d4b3c', 10, 14, 404, 2, 2, 3.4);
  const roofPBR = makeRoofTilePBR(505, 3, 2);

  const plasterPBR = makeSurfacePBR({
    colorA: '#d6c8b2', colorB: '#f2e8d8',
    scaleX: 1, scaleY: 1, period: 6, seed: 606,
    repX: 2, repY: 2, normalStrength: 1.6, minRough: 0.78, maxRough: 0.96
  });

  const sandPBR = makeSurfacePBR({
    colorA: '#c4ab7e', colorB: '#e3cfab',
    scaleX: 1, scaleY: 1, period: 8, seed: 707,
    rippleAmp: 0.35, rippleFreq: 18,
    repX: 18, repY: 6, normalStrength: 2.2, minRough: 0.85, maxRough: 0.99
  });

  const grassPBR = makeSurfacePBR({
    colorA: '#4e6036', colorB: '#7d8c52',
    scaleX: 1, scaleY: 1, period: 8, seed: 808,
    repX: 24, repY: 20, normalStrength: 2.0, minRough: 0.86, maxRough: 0.99
  });

  const roadPBR = makeSurfacePBR({
    colorA: '#958978', colorB: '#c5b8a1',
    scaleX: 1, scaleY: 1, period: 14, seed: 909,
    repX: 12, repY: 2, normalStrength: 2.4, minRough: 0.8, maxRough: 0.96
  });

  const barkPBR = makeSurfacePBR({
    colorA: '#3b281c', colorB: '#6d4e37',
    scaleX: 2, scaleY: 0.5, period: 10, seed: 1010,
    repX: 2, repY: 4, normalStrength: 3.6, minRough: 0.86, maxRough: 0.99
  });

  const rockPBR = makeSurfacePBR({
    colorA: '#545049', colorB: '#8f887d',
    scaleX: 1, scaleY: 1, period: 8, seed: 1111,
    repX: 2, repY: 2, normalStrength: 4.0, minRough: 0.82, maxRough: 0.98
  });

  const canvasBump = makeCanvasBump();

  const allSets = [
    oakTex, larchTex, stonePBR, brickPBR, roofPBR,
    plasterPBR, sandPBR, grassPBR, roadPBR, barkPBR, rockPBR
  ];

  function dispose() {
    allSets.forEach((set) => {
      set.map?.dispose();
      set.normalMap?.dispose();
      set.roughnessMap?.dispose();
      if (set.bumpMap && set.bumpMap !== set.roughnessMap) {
        set.bumpMap.dispose();
      }
    });
    canvasBump.dispose();
  }

  return {
    oakTex,
    larchTex,
    stoneTex: stonePBR.map,
    brickTex: brickPBR.map,
    roofTex: roofPBR.map,
    stonePBR,
    brickPBR,
    roofPBR,
    plasterPBR,
    sandPBR,
    grassPBR,
    roadPBR,
    barkPBR,
    rockPBR,
    canvasBump,
    dispose
  };
}

export function createSailTextureController() {
  const canvas = document.createElement('canvas');
  canvas.width = TEX_SIZE;
  canvas.height = TEX_SIZE;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = ANISO_LEVEL;

  function redraw(ship) {
    const ctx = canvas.getContext('2d');
    const h = ship.heraldry;
    const baseHex = (HERALDRY_COLORS.find((c) => c.id === h.base) || HERALDRY_COLORS[0]).hex;
    const accHex = (HERALDRY_COLORS.find((c) => c.id === h.accent) || HERALDRY_COLORS[1]).hex;

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
    ctx.fillStyle = accHex;

    if (h.geom === 'Franja doble') {
      ctx.fillRect(0, 75, 512, 62);
      ctx.fillRect(0, 355, 512, 62);
    } else if (h.geom === 'Diagonal') {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(512, 380);
      ctx.lineTo(512, 512);
      ctx.lineTo(0, 130);
      ctx.closePath();
      ctx.fill();
    } else if (h.geom === 'Cuartelado') {
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillRect(256, 256, 256, 256);
    } else if (h.geom === 'Partido vertical') {
      ctx.fillRect(256, 0, 256, 512);
    } else {
      ctx.lineWidth = 42;
      ctx.strokeStyle = accHex;
      ctx.strokeRect(21, 21, 470, 470);
    }

    ctx.save();
    ctx.translate(256, 256);
    ctx.strokeStyle = '#18120c';
    ctx.fillStyle = '#f6eedc';
    ctx.lineWidth = 7;

    if (h.emblem === 'Rueda solar Scarpa') {
      ctx.beginPath();
      ctx.arc(0, 0, 76, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 76, Math.sin(a) * 76);
        ctx.stroke();
      }
    } else if (h.emblem === 'Estrella 7 mares') {
      ctx.beginPath();
      for (let i = 0; i < 14; i++) {
        const r = i % 2 === 0 ? 82 : 34;
        const a = (i * Math.PI) / 7;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (h.emblem === 'Ojo apotropaico') {
      ctx.beginPath();
      ctx.ellipse(0, 0, 84, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#17384f';
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
    } else if (h.emblem === 'Cruz / Ancla') {
      ctx.beginPath();
      ctx.moveTo(0, -72);
      ctx.lineTo(0, 68);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-44, -32);
      ctx.lineTo(44, -32);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 30, 42, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -72, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (h.emblem === 'Caballa') {
      ctx.beginPath();
      ctx.ellipse(-10, 0, 72, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(56, 0);
      ctx.lineTo(90, -28);
      ctx.lineTo(90, 28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#18120c';
      ctx.beginPath();
      ctx.arc(-48, -5, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (h.emblem === 'Media luna') {
      ctx.beginPath();
      ctx.arc(0, 0, 66, 0.25 * Math.PI, 1.75 * Math.PI);
      ctx.arc(24, 0, 52, 1.65 * Math.PI, 0.35 * Math.PI, true);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#18120c';
      ctx.font = 'bold 52px Georgia';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(h.emblem[0], 0, 4);
    }
    ctx.restore();

    ctx.strokeStyle = 'rgba(35,24,14,0.22)';
    ctx.lineWidth = 2;
    for (let x = 64; x < 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }

    const grad = ctx.createLinearGradient(0, 380, 0, 512);
    grad.addColorStop(0, 'rgba(30,20,10,0)');
    grad.addColorStop(1, 'rgba(30,20,10,0.28)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 380, 512, 132);

    ship.scars.filter((s) => s.part === 'velas' || s.part === 'jarcia').forEach((_, idx) => {
      const px = 70 + ((idx * 133) % 340);
      const py = 90 + ((idx * 107) % 300);
      ctx.fillStyle = '#dfd3bc';
      ctx.fillRect(px, py, 52, 42);
      ctx.strokeStyle = '#3b2c1a';
      ctx.lineWidth = 3;
      ctx.strokeRect(px, py, 52, 42);
    });

    texture.needsUpdate = true;
  }

  return { texture, redraw };
}
